// One Stripe checkout per customer, for exactly what they picked. Needs the secret STRIPE_KEY, typed into Cloudflare by the account owner.
import { item } from './prices.js';

// A test copy can never take real money, and the live one can never run on play money.
export const stripeOn = env => new RegExp(env.TEST === '1' || env.DEV === '1' ? '^(sk|rk)_test_' : '^(sk|rk)_live_').test(env.STRIPE_KEY || '');

// The payment form sits on our own page when the public key is there too (STRIPE_PUBLIC_KEY, made to be seen by browsers). Without it, Stripe's own page opens.
export const publicKey = env => stripeOn(env) && new RegExp(env.TEST === '1' || env.DEV === '1' ? '^pk_test_' : '^pk_live_').test(env.STRIPE_PUBLIC_KEY || '') ? env.STRIPE_PUBLIC_KEY : '';
// Stripe's script and its API speak the same version. Change both together.
const VERSION = '2026-03-25.dahlia'; export const scriptUrl = env => (env.DEV === '1' && env.STRIPE_JS) || 'https://js.stripe.com/dahlia/stripe.js';
// What our page has to allow for the form (docs.stripe.com/security/guide).
export const policy = env => { const dev = env.DEV === '1' && env.STRIPE_JS ? ` ${new URL(env.STRIPE_JS).origin}` : ''; return { 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': `default-src 'self'; img-src 'self' data: https://*.stripe.com https://*.link.com; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://*.js.stripe.com https://checkout.stripe.com${dev}; connect-src 'self' https://api.stripe.com https://checkout.stripe.com https://link.com https://*.link.com${dev}; frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://checkout.stripe.com https://link.com https://*.link.com; frame-ancestors 'self'; base-uri 'none'; form-action 'self'` }; };

const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => { const p = at ? `${at}[${k}]` : k; return v == null ? [] : typeof v === 'object' ? flat(v, p) : [[p, String(v)]]; });
async function call(env, method, path, params = {}, once) {
  const host = (env.DEV === '1' && env.STRIPE_API) || 'https://api.stripe.com', body = new URLSearchParams(flat(params)), get = method === 'GET';
  const r = await fetch(`${host}/v1/${path}${get && body.size ? '?' + body : ''}`, { method, signal: AbortSignal.timeout(15_000), headers: { authorization: `Bearer ${env.STRIPE_KEY}`, 'stripe-version': VERSION, ...(once ? { 'idempotency-key': once } : {}) }, ...(get ? {} : { body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(`Stripe ${path.split('?')[0]}: ${j.error?.message || r.status}`), { status: r.status }); return j;
}

// Finds our price in Stripe by a name that includes the amount, and makes it when it is not there yet. So a new number in prices.js becomes
// a new price in Stripe, and the old one stays as it was for the people already on it. A price we set for one customer works the same way.
export async function priceId(env, key, usd = item(key).usd) {
  const x = item(key), id = x.id || key, cents = usd * 100, look = `ccg_${id}_${cents}_${x.every || 'once'}`, product = `ccg_${id}`;
  const right = p => p.active !== false && p.unit_amount === cents && p.currency === 'usd' && (p.recurring?.interval || '') === (x.every || '') && (p.recurring?.interval_count || 1) === 1;
  let p = (await call(env, 'GET', 'prices', { lookup_keys: [look], active: true })).data?.[0];
  if (!p) {
    await call(env, 'GET', `products/${product}`).catch(e => { if (e.status !== 404) throw e; return call(env, 'POST', 'products', { id: product, name: x.name, description: x.line }); });
    p = await call(env, 'POST', 'prices', { product, currency: 'usd', unit_amount: cents, lookup_key: look, ...(x.every ? { recurring: { interval: x.every } } : {}) }, look);
  }
  if (!right(p)) throw new Error(`The Stripe price ${look} does not match prices.js`);
  return p.id;
}

// Takes the one-time part only, and saves the card (or bank account) for the monthly plan, which startPlan makes when the site is live. `terms` is what
// they agree to, shown beside Stripe's own button. Ways to pay follow what is switched on in the Stripe dashboard. Closes by itself after two hours.
// cart.run: only the monthly plan, charged now and every month, so Stripe makes the subscription itself. add: something bought later, by the same Stripe customer.
export async function openCheckout(env, { slug, email, origin, cart, n, terms, add, customer }) {
  const items = await Promise.all(cart.lines.filter(l => cart.run || !l.every).map(async l => ({ price: await priceId(env, l.key, l.usd), quantity: l.qty }))), what = cart.lines.map(l => `${l.key}:${l.qty}`).join(' '), here = !!publicKey(env), order = { preview: slug, cart: what, monthly: cart.monthly }, at = `${origin}${add ? '/add' : ''}`;
  if (here) await call(env, 'POST', 'payment_method_domains', { domain_name: new URL(origin).hostname }).catch(e => console.error('wallets', e?.message)); // Apple Pay and Google Pay need to know our address
  const s = await call(env, 'POST', 'checkout/sessions', {
    ...(cart.run ? { mode: 'subscription', subscription_data: { metadata: order } } : { mode: 'payment', payment_intent_data: { ...(add ? {} : { setup_future_usage: 'off_session' }), metadata: order }, ...(customer ? {} : { customer_creation: 'always' }) }),
    ...(customer ? { customer } : { customer_email: email }), line_items: items, client_reference_id: slug, adaptive_pricing: { enabled: false }, metadata: order, ...(terms ? { custom_text: { submit: { message: terms } } } : {}), expires_at: Math.floor(Date.now() / 1000) + 7200,
    ...(here ? { ui_mode: 'embedded_page', return_url: `${at}/paid` } : { success_url: `${at}/paid`, cancel_url: add ? at : `${origin}/buy` }),
  }, `${slug}${add ? '-add' : ''}-${n}`);
  // The last word on the total: if Stripe would charge anything but what we showed, nobody gets sent there.
  if (s.amount_total !== cart.today * 100 || s.currency !== 'usd' || !(here ? s.client_secret : s.url)) { await closeCheckout(env, s.id); throw new Error(`Stripe wanted ${s.amount_total}, we showed ${cart.today * 100}`); }
  return here ? { id: s.id, form: s.client_secret, lines: items } : { id: s.id, url: s.url, lines: items };
}
// The monthly plan, on the card or bank account they paid with. `first` is the day of the first $200: an hour from now, or a month from now when the first
// month is free. It goes in as a trial, so that first bill is a normal monthly one and Stripe tries again and emails them by itself when a card fails.
export async function startPlan(env, { slug, customer, intent, cart, first, n }) {
  const had = (await call(env, 'GET', 'subscriptions', { customer, limit: 100 })).data?.find(s => s.metadata?.preview === slug); if (had) return had.id; // never two plans for one site
  const pm = (await call(env, 'GET', `payment_intents/${intent}`)).payment_method, card = typeof pm === 'string' ? pm : pm?.id; if (!card) throw new Error('Stripe has no saved card for them');
  await call(env, 'POST', `customers/${customer}`, { invoice_settings: { default_payment_method: card } });
  const items = await Promise.all(cart.lines.filter(l => l.every).map(async l => ({ price: await priceId(env, l.key, l.usd), quantity: l.qty })));
  return (await call(env, 'POST', 'subscriptions', { customer, items, default_payment_method: card, off_session: true, trial_end: Math.floor(Math.max(first, Date.now() + 3600_000) / 1000), metadata: { preview: slug } }, `${slug}-plan-${n}`)).id;
}
export const closeCheckout = (env, id) => call(env, 'POST', `checkout/sessions/${id}/expire`);
export const readPlan = (env, id) => call(env, 'GET', `subscriptions/${id}`);
export const readCheckout = (env, id) => call(env, 'GET', `checkout/sessions/${id}`);
// What was really paid for, from Stripe itself. Says what is different from the order we saved, or nothing.
export async function compareOrder(env, id, lines) {
  const got = (await call(env, 'GET', `checkout/sessions/${id}/line_items`, { limit: 100 })).data || [], key = l => `${l.quantity} x ${l.price?.id || l.price}`, a = lines.map(key).sort().join(', '), b = got.map(key).sort().join(', ');
  return a === b ? '' : `We saved ${a}. Stripe has ${b}.`;
}
