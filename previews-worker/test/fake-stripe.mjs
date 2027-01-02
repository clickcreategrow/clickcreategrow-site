// A small stand-in for Stripe, so the whole buying path can be tested without a key. It adds up the bill the way Stripe does.
import http from 'node:http';
export function fakeStripe(port = 8798) {
  const db = { products: {}, prices: [], sessions: {}, subs: [], log: [], extra: 0 };
  // The monthly plan alone makes its subscription at the checkout, the way Stripe does.
  const paid = x => { if (x.mode !== 'subscription') return { status: 'complete', payment_status: 'paid', customer: 'cus_1', payment_intent: 'pi_1' }; const id = `sub_${db.subs.length + 1}`; db.subs.push({ id, status: 'active', usd: x.items.filter(l => l.p.recurring).reduce((n, l) => n + l.p.unit_amount / 100, 0), metadata: { preview: x.plan } }); return { status: 'complete', payment_status: 'paid', customer: 'cus_1', payment_intent: null, subscription: id }; };
  const srv = http.createServer(async (q, s) => {
    s.setHeader('access-control-allow-origin', '*'); let raw = ''; for await (const c of q) raw += c; const u = new URL(q.url, 'http://x'), b = new URLSearchParams(raw), out = (o, c = 200) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); }, no = (m, c = 400) => out({ error: { message: m } }, c), path = u.pathname.replace('/v1/', '');
    // A pretend Stripe.js: shows the bill the way the real form does, and pays it.
    if (u.pathname === '/stripe.js') { s.writeHead(200, { 'content-type': 'text/javascript' }); return s.end(`window.Stripe=function(){return{createEmbeddedCheckoutPage:async function(o){var c=await o.fetchClientSecret(),h='http://localhost:${port}/bill/'+c.split('_secret_')[0],b=await(await fetch(h)).json(),box;return{mount:function(q){box=document.querySelector(q);box.innerHTML='<div style="border:2px dashed #aab;border-radius:12px;padding:24px;font:18px/1.6 sans-serif"><b>Pretend Stripe form</b><br>'+b.lines.join('<br>')+'<br><b>Total due today $'+b.total/100+'</b><br><button id="fakepay">Pay</button></div>';document.getElementById('fakepay').onclick=async function(){await fetch(h+'?pay=1');location.href=b.back}},destroy:function(){box.innerHTML=''}}}}}`); }
    const bill = /^\/bill\/(.+)$/.exec(u.pathname); if (bill) { const x = db.sessions[bill[1]]; if (u.searchParams.get('pay')) Object.assign(x, paid(x)); return out({ total: x.amount_total, back: x.return_url, lines: x.items.map(l => `${l.n} x ${db.products[l.p.product].name}, $${l.p.unit_amount * l.n / 100}`) }); }
    db.log.push(`${q.method} ${path}`); if (!/^Bearer (sk|rk)_test_/.test(q.headers.authorization || '')) return no('key', 401);
    if (path === 'prices' && q.method === 'GET') return out({ data: db.prices.filter(p => p.lookup_key === u.searchParams.get('lookup_keys[0]')) });
    if (path === 'prices') { if (!db.products[b.get('product')]) return no('No such product', 404); if (db.prices.some(p => p.lookup_key === b.get('lookup_key'))) return no('lookup key taken'); const p = { id: `price_${db.prices.length + 1}`, active: true, currency: b.get('currency'), unit_amount: +b.get('unit_amount'), lookup_key: b.get('lookup_key'), product: b.get('product'), recurring: b.get('recurring[interval]') ? { interval: b.get('recurring[interval]'), interval_count: 1 } : null }; db.prices.push(p); return out(p); }
    if (path === 'products') { const p = { id: b.get('id'), name: b.get('name') }; if (db.products[p.id]) return no('exists'); db.products[p.id] = p; return out(p); }
    if (path === 'payment_method_domains') return out({ id: 'pmd_1', domain_name: b.get('domain_name') });
    let m = /^products\/(.+)$/.exec(path); if (m) return db.products[m[1]] ? out(db.products[m[1]]) : no('No such product', 404);
    if (path === 'checkout/sessions') {
      const lines = []; for (let i = 0; b.has(`line_items[${i}][price]`); i++) lines.push({ p: db.prices.find(p => p.id === b.get(`line_items[${i}][price]`)), n: +b.get(`line_items[${i}][quantity]`) });
      const mode = b.get('mode'), has = k => [...b.keys()].some(x => x.startsWith(k)), terms = b.get('custom_text[submit][message]') || '', again = b.get('customer') === 'cus_1';
      if (mode === 'subscription') { if (!lines.some(l => l.p.recurring) || has('payment_intent_data') || has('customer_creation') || !b.get('subscription_data[metadata][preview]')) return no('mode'); if (!/every month, starting today, until you cancel/.test(terms)) return no('terms'); }
      else { if (mode !== 'payment' || lines.some(l => l.p.recurring) || has('subscription_data') || (again ? has('customer_') : b.get('customer_creation') !== 'always')) return no('mode'); if (!/\/add/.test(b.get('return_url') || b.get('success_url')) && (b.get('payment_intent_data[setup_future_usage]') !== 'off_session' || !/every month, starting the day your website goes live, until you cancel/.test(terms))) return no('terms'); }
      if (terms.length > 1200) return no('terms'); const id = `cs_test_${Object.keys(db.sessions).length + 1}`, sum = f => lines.filter(f).reduce((n, l) => n + l.p.unit_amount * l.n, 0);
      if (b.get('ui_mode') === 'embedded_page' ? !b.get('return_url') || b.has('success_url') || b.has('cancel_url') : !b.get('success_url')) return no('return address');
      return out(db.sessions[id] = { id, mode, customer: b.get('customer'), plan: b.get('subscription_data[metadata][preview]'), items: lines, ui_mode: b.get('ui_mode'), client_secret: `${id}_secret_x`, return_url: b.get('return_url'), status: 'open', payment_status: 'unpaid', currency: 'usd', amount_total: sum(() => true) + db.extra, url: `http://localhost:${port}/pay/${id}`, client_reference_id: b.get('client_reference_id'), customer_email: b.get('customer_email'), success_url: b.get('success_url'), cancel_url: b.get('cancel_url'), metadata: { cart: b.get('metadata[cart]'), monthly: b.get('metadata[monthly]') } });
    }
    m = /^checkout\/sessions\/([^/]+)\/line_items$/.exec(path); if (m) return out({ data: (db.swap || db.sessions[m[1]].items).map(l => ({ quantity: l.n, price: { id: l.p.id } })) });
    m = /^checkout\/sessions\/([^/]+)(\/expire)?$/.exec(path); const x = m && db.sessions[m[1]];
    if (x) { if (m[2]) { if (x.status !== 'open') return no('not open'); x.status = 'expired'; } return out(x); }
    if (path === 'payment_intents/pi_1') return out({ id: 'pi_1', payment_method: 'pm_1' });
    if (path === 'customers/cus_1') { db.card = b.get('invoice_settings[default_payment_method]'); return out({ id: 'cus_1' }); }
    if (path === 'subscriptions' && q.method === 'GET') return out({ data: db.subs });
    if (path === 'subscriptions') { if (db.broken) return no('The card was not saved'); const p = db.prices.find(p => p.id === b.get('items[0][price]')), t = +b.get('trial_end'); if (b.get('customer') !== 'cus_1' || b.get('default_payment_method') !== 'pm_1' || !p?.recurring || !(t > Date.now() / 1000 + 60)) return no('plan'); const x = { id: `sub_${db.subs.length + 1}`, status: 'trialing', trial_end: t, usd: p.unit_amount / 100, metadata: { preview: b.get('metadata[preview]') } }; db.subs.push(x); return out(x); }
    if (path === 'subscriptions/sub_1') return out({ id: 'sub_1', status: 'active', ...db.plan });
    m = /^\/pay\/(.+)$/.exec(u.pathname); no('nothing here', 404);
  }).listen(port);
  return { db, bank(id) { Object.assign(db.sessions[id], { status: 'complete' }); }, pay(id) { Object.assign(db.sessions[id], paid(db.sessions[id])); }, close: () => srv.close() };
}
if (process.argv[1]?.endsWith('fake-stripe.mjs')) { fakeStripe(); console.log('fake Stripe on 8798'); }
