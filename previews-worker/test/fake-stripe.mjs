// A small stand-in for Stripe, so the whole buying path can be tested without a key. It adds up the bill the way Stripe does.
import http from 'node:http';
export function fakeStripe(port = 8798) {
  const db = { products: {}, prices: [], sessions: {}, log: [], extra: 0 };
  const srv = http.createServer(async (q, s) => {
    let raw = ''; for await (const c of q) raw += c; const u = new URL(q.url, 'http://x'), b = new URLSearchParams(raw), out = (o, c = 200) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(o)); }, no = (m, c = 400) => out({ error: { message: m } }, c), path = u.pathname.replace('/v1/', '');
    db.log.push(`${q.method} ${path}`); if (!/^Bearer (sk|rk)_test_/.test(q.headers.authorization || '')) return no('key', 401);
    if (path === 'prices' && q.method === 'GET') return out({ data: db.prices.filter(p => p.lookup_key === u.searchParams.get('lookup_keys[0]')) });
    if (path === 'prices') { if (!db.products[b.get('product')]) return no('No such product', 404); if (db.prices.some(p => p.lookup_key === b.get('lookup_key'))) return no('lookup key taken'); const p = { id: `price_${db.prices.length + 1}`, active: true, currency: b.get('currency'), unit_amount: +b.get('unit_amount'), lookup_key: b.get('lookup_key'), product: b.get('product'), recurring: b.get('recurring[interval]') ? { interval: b.get('recurring[interval]'), interval_count: 1 } : null }; db.prices.push(p); return out(p); }
    if (path === 'products') { const p = { id: b.get('id'), name: b.get('name') }; if (db.products[p.id]) return no('exists'); db.products[p.id] = p; return out(p); }
    let m = /^products\/(.+)$/.exec(path); if (m) return db.products[m[1]] ? out(db.products[m[1]]) : no('No such product', 404);
    if (path === 'checkout/sessions') {
      const lines = []; for (let i = 0; b.has(`line_items[${i}][price]`); i++) lines.push({ p: db.prices.find(p => p.id === b.get(`line_items[${i}][price]`)), n: +b.get(`line_items[${i}][quantity]`) });
      if (b.get('mode') !== 'subscription' || !lines.some(l => l.p.recurring)) return no('mode'); const id = `cs_test_${Object.keys(db.sessions).length + 1}`, sum = f => lines.filter(f).reduce((n, l) => n + l.p.unit_amount * l.n, 0);
      return out(db.sessions[id] = { id, status: 'open', payment_status: 'unpaid', currency: 'usd', amount_total: sum(() => true) + db.extra, monthly: sum(l => l.p.recurring), url: `http://localhost:${port}/pay/${id}`, client_reference_id: b.get('client_reference_id'), customer_email: b.get('customer_email'), success_url: b.get('success_url'), cancel_url: b.get('cancel_url'), metadata: { cart: b.get('metadata[cart]') } });
    }
    m = /^checkout\/sessions\/([^/]+)(\/expire)?$/.exec(path); const x = m && db.sessions[m[1]];
    if (x) { if (m[2]) { if (x.status !== 'open') return no('not open'); x.status = 'expired'; } return out(x); }
    m = /^\/pay\/(.+)$/.exec(u.pathname); no('nothing here', 404);
  }).listen(port);
  return { db, pay(id) { Object.assign(db.sessions[id], { status: 'complete', payment_status: 'paid', customer: 'cus_1', subscription: 'sub_1' }); }, close: () => srv.close() };
}
if (process.argv[1]?.endsWith('fake-stripe.mjs')) { fakeStripe(); console.log('fake Stripe on 8798'); }
