// One Stripe checkout per customer, for exactly what they picked. Needs the secret STRIPE_KEY, typed into Cloudflare by the account owner.
import { item } from './prices.js';

// A test copy can never take real money, and the live one can never run on play money.
export const stripeOn = env => new RegExp(env.TEST === '1' || env.DEV === '1' ? '^(sk|rk)_test_' : '^(sk|rk)_live_').test(env.STRIPE_KEY || '');

const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => { const p = at ? `${at}[${k}]` : k; return v == null ? [] : typeof v === 'object' ? flat(v, p) : [[p, String(v)]]; });
async function call(env, method, path, params = {}, once) {
  const host = (env.DEV === '1' && env.STRIPE_API) || 'https://api.stripe.com', body = new URLSearchParams(flat(params)), get = method === 'GET';
  const r = await fetch(`${host}/v1/${path}${get && body.size ? '?' + body : ''}`, { method, signal: AbortSignal.timeout(15_000), headers: { authorization: `Bearer ${env.STRIPE_KEY}`, 'stripe-version': '2025-03-31.basil', ...(once ? { 'idempotency-key': once } : {}) }, ...(get ? {} : { body }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(`Stripe ${path.split('?')[0]}: ${j.error?.message || r.status}`), { status: r.status }); return j;
}

// Finds our price in Stripe by a name that includes the amount, and makes it when it is not there yet. So a new number in prices.js becomes
// a new price in Stripe, and the old one stays as it was for the people already on it.
export async function priceId(env, key) {
  const x = item(key), cents = x.usd * 100, look = `ccg_${key}_${cents}_${x.every || 'once'}`, product = `ccg_${key}`;
  const right = p => p.active !== false && p.unit_amount === cents && p.currency === 'usd' && (p.recurring?.interval || '') === (x.every || '') && (p.recurring?.interval_count || 1) === 1;
  let p = (await call(env, 'GET', 'prices', { lookup_keys: [look], active: true })).data?.[0];
  if (!p) {
    await call(env, 'GET', `products/${product}`).catch(e => { if (e.status !== 404) throw e; return call(env, 'POST', 'products', { id: product, name: x.name, description: x.line }); });
    p = await call(env, 'POST', 'prices', { product, currency: 'usd', unit_amount: cents, lookup_key: look, ...(x.every ? { recurring: { interval: x.every } } : {}) }, look);
  }
  if (!right(p)) throw new Error(`The Stripe price ${look} does not match prices.js`);
  return p.id;
}

// Monthly things repeat; one-time things go on the first bill only. Closes by itself after two hours.
export async function openCheckout(env, { slug, email, origin, cart, n }) {
  const items = await Promise.all(cart.lines.map(async l => ({ price: await priceId(env, l.key), quantity: l.qty }))), what = cart.lines.map(l => `${l.key}:${l.qty}`).join(' ');
  const s = await call(env, 'POST', 'checkout/sessions', {
    mode: 'subscription', line_items: items, client_reference_id: slug, customer_email: email, payment_method_types: ['card'], adaptive_pricing: { enabled: false },
    metadata: { preview: slug, cart: what }, subscription_data: { metadata: { preview: slug, cart: what } }, expires_at: Math.floor(Date.now() / 1000) + 7200,
    success_url: `${origin}/paid`, cancel_url: `${origin}/buy`,
  }, `${slug}-${n}`);
  // The last word on the total: if Stripe would charge anything but what we showed, nobody gets sent there.
  if (s.amount_total !== cart.today * 100 || s.currency !== 'usd' || !s.url) { await closeCheckout(env, s.id); throw new Error(`Stripe wanted ${s.amount_total}, we showed ${cart.today * 100}`); }
  return { id: s.id, url: s.url };
}
export const closeCheckout = (env, id) => call(env, 'POST', `checkout/sessions/${id}/expire`);
export const readCheckout = (env, id) => call(env, 'GET', `checkout/sessions/${id}`);
