// Runs the real Worker locally in several setups and checks the whole flow: limits, approval, failures, spending, expiry, emails.
import { spawn } from 'node:child_process'; import { readFileSync, readdirSync, statSync, mkdtempSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import assert from 'node:assert/strict';
const lead = (n, o = {}) => ({ ...JSON.parse(readFileSync(new URL(`./samples/${n}.json`, import.meta.url))), id: `${n}-${Math.random().toString(36).slice(2)}`, ...o }), wait = ms => new Promise(r => setTimeout(r, ms));
import { fakeStripe } from './fake-stripe.mjs';
const procs = [];
async function up(port, vars) {
  const v = { AI_PROVIDER: 'sample', PICTURES: '0', DEV: '1', TEST: '0', APPROVE_FIRST: '0', PER_VISITOR_DAY: '100', SAMPLE_DELAY: '1', ...vars };
  const p = spawn('npx', ['wrangler', 'dev', '--port', port, '--inspector-port', port + 1000, '--persist-to', mkdtempSync(join(tmpdir(), 'ccg-')), ...Object.entries(v).flatMap(([k, x]) => ['--var', `${k}:${x}`])], { detached: true }); procs.push(p);
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  for (let i = 0; i < 120 && !log.includes('Ready on'); i++) await wait(250); assert.ok(log.includes('Ready on'), log);
  const o = `http://localhost:${port}`; const post = l => fetch(o + '/start', { method: 'POST', body: JSON.stringify(l) }).then(async r => ({ status: r.status, ...(await r.json()) }));
  return { o, post, log: () => log, async open(url) { const m = /(.*\/p\/[^/]+)\/\?k=(.+)/.exec(url), h = { cookie: 'k=' + m[2] }; return { base: m[1], h, get: (p = '/', hh = h) => fetch(m[1] + p, { headers: hh, redirect: 'manual' }), async until(re, ms = 15000) { const t = Date.now(); let s = ''; while (Date.now() - t < ms) { s = await (await this.get()).text(); if (re.test(s)) return s; await wait(200); } throw new Error('never saw ' + re + ' in ' + s.replace(/<style[^]*?<\/style>/g, '').slice(0, 1500)); } }; } };
}
const mails = log => [...log.matchAll(/(\/\S+\.(?:txt|html|eml))/g)].map(m => { try { return readFileSync(m[1], 'utf8'); } catch { return ''; } }).join('\n---\n');
const T = [];
const test = (name, f) => T.push([name, f]);
test('ready preview, edits, guests, emails', async () => {
  const s = await up(8801, {}), l = lead('plumber', { addons: [{ key: 'logo', title: 'Logo design', price: '$100' }] }), r = await s.post(l); assert.ok(r.ok);
  assert.equal((await s.post(lead('plumber', { kind: 'request' }))).status, 400, 'extras-only requests never start a preview');
  assert.equal((await s.post(l)).url, r.url, 'same request gives the same preview');
  const p = await s.open(r.url), first = await p.until(/id="ccg-owner"/);
  const r2 = await s.open((await s.post(lead('plumber'))).url), other = await r2.until(/id="ccg-owner"/), sig = h => /<body class="([^"]+)/.exec(h)[1] + /--disp:"[^"]+/.exec(h)[0]; assert.notEqual(sig(first), sig(other), 'two plumbers, two sites');
  const guest = await (await p.get('/', {})).text(); assert.ok(guest.includes('Marlin Plumbing') && !guest.includes('ccg-owner') && guest.includes('by ClickCreateGrow') && !guest.includes('data-open="want"'));
  assert.match((await p.get('/', {})).headers.get('x-robots-tag'), /noindex/);
  const ask = (h, body) => fetch(p.base + '/change', { method: 'POST', headers: h, body: JSON.stringify(body) });
  assert.equal((await ask({}, { text: 'x' })).status, 403, 'guests cannot ask for changes'); assert.equal((await ask({ ...p.h, origin: 'https://evil.example' }, { text: 'x' })).status, 403, 'other sites cannot either');
  assert.equal((await ask(p.h, { text: ' ' })).status, 400); assert.ok((await ask(p.h, { text: 'Make it green <b>please</b>' })).ok); assert.equal((await fetch(p.base + '/edit', { method: 'POST', headers: p.h, body: '{}' })).status, 404, 'no editing route');
  for (let i = 0; i < 9; i++) await ask(p.h, { text: 'again' }); assert.equal((await ask(p.h, { text: 'one too many' })).status, 429);
  for (const x of ['/', '/buy']) for (const [, js] of (await (await p.get(x)).text()).matchAll(/<script>([^]*?)<\/script>/g)) new Function(js); // every script on the page parses
  { const h = await (await p.get('/')).text(); assert.match(h, /Your saved changes/); assert.match(h, /Make it green &lt;b&gt;/); assert.match(h, /right after you sign up/); assert.ok((await ask(p.h, { undo: +/data-undo="(\d+)"/.exec(h)[1] })).ok); assert.ok(!(await (await p.get('/')).text()).includes('Make it green')); assert.ok((await ask(p.h, { text: 'Take out <i>gutters</i>' })).ok); }
  assert.equal((await p.get('/about')).status, 404, 'the free preview is one page'); assert.equal((await p.get('/nope')).status, 404); assert.equal((await fetch(s.o + '/p/not-a-real-abc123/')).status, 404);
  const pages = (h, d) => fetch(p.base + '/pages', { method: 'POST', headers: h, body: JSON.stringify(d) }); assert.equal((await pages({}, { op: 'add', name: 'Prices' })).status, 403, 'guests cannot pick pages');
  assert.ok((await pages(p.h, { op: 'add', name: 'Prices' })).ok); const box = await (await p.get('/')).text(); assert.match(box, /data-page="4">Prices/); assert.match(box, /\$30 one time<\/b>/);
  assert.ok((await fetch(p.base + '/want', { method: 'POST', headers: p.h, body: '{"today":330,"monthly":200}' })).ok); await wait(500);
  const m = mails(s.log()) + s.log(); assert.match(m, /Your website preview for Marlin Plumbing/); assert.match(m, /New preview: Marlin Plumbing/); assert.ok(!/AI cost|Built in|max_tokens/.test(m)); assert.match(m, /They want it/); assert.match(m, /Extra page: \$30 one time/); assert.equal((await pages(p.h, { op: 'add', name: 'Late' })).status, 409); assert.ok(!/Change asked for|Make it green/.test(m), 'changes wait for the purchase, no email'); assert.equal((await ask(p.h, { text: 'late' })).status, 409); assert.match(m, /it stays up until/); { const f = await (await p.get('/setup')).text(); assert.match(f, /Take out &lt;i&gt;gutters/, 'what they typed on the preview is already in the form'); assert.ok(!/id="ccg-ask"/.test(await (await p.get('/')).text())); } assert.match(m, /Logo design: \$100 one time/); assert.ok(!guest.includes('Logo design'));
});
test('approval first', async () => {
  const s = await up(8802, { APPROVE_FIRST: '1' }), r = await s.post(lead('spa')), p = await s.open(r.url);
  await p.until(/final look/); await wait(500); assert.ok(!(mails(s.log()) + s.log()).includes('Your website preview for'), 'nothing goes to the customer yet');
  const a = /approve\?a=3?D?([a-z0-9]{24})/.exec(mails(s.log()) + s.log())?.[1]; assert.ok(a, 'owner email has the approve link');
  assert.equal((await p.get('/approve?a=wrong', {})).status, 403); assert.match(await (await p.get('/approve?a=' + a, {})).text(), /Send it to the customer/); await p.until(/final look/);
  await fetch(p.base + '/approve?a=' + a, { method: 'POST' }); await p.until(/id="ccg-owner"/); await wait(500); assert.match(mails(s.log()) + s.log(), /Your website preview for Solana/);
  const r2 = await s.post(lead('bakery')); await (await s.open(r2.url)).until(/id="ccg-owner"/); // second one is automatic
});
test('AI failure retries, then waits for a person', async () => {
  const s = await up(8803, {}), l = lead('barber'); delete l.sample; const r = await s.post(l), p = await s.open(r.url);
  await p.until(/ccg-live/); await wait(5000); assert.ok((s.log().match(/build.*no_sample|no_sample/g) || []).length >= 2, 'it tried again'); assert.ok((await p.get('/')).ok);
});
test('one checkout with the exact total', async () => {
  const st = fakeStripe(8798), s = await up(8812, { STRIPE_KEY: 'sk_test_x', STRIPE_API: 'http://localhost:8798' }), p = await s.open((await s.post(lead('plumber', { addons: [{ key: 'logo', title: 'Logo design', price: '$100 one time' }, { key: 'lead', title: 'Lead finder', price: 'coming soon' }] }))).url); await p.until(/id="ccg-owner"/);
  const go = (path, d, h = p.h) => fetch(p.base + path, { method: 'POST', headers: h, body: JSON.stringify(d) }).then(async r => ({ status: r.status, ...(await r.json()) })), buy = async () => (await p.get('/buy')).text();
  assert.match(await buy(), /value="logo" checked/, 'picked on the pricing page, so already ticked'); assert.match(await buy(), /Due today<\/dt><dd>\$300/); assert.equal((await fetch(p.base + '/buy')).status, 404, 'only the owner sees it');
  assert.equal((await go('/cart', { key: 'logo', on: false })).cart.sum.today, 200); for (const key of ['mct', 'lead', 'cards', 'web', 'nope']) assert.equal((await go('/cart', { key, on: true })).status, 400, key);
  await go('/pages', { op: 'add', name: 'Prices' }); assert.deepEqual((await go('/pages', { op: 'add', name: 'Gallery' })).cart.sum, { today: 260, monthly: 200 });
  const old = await go('/want', { today: 200, monthly: 200 }); assert.equal(old.status, 409); assert.equal(old.cart.sum.today, 260, 'a stale screen never reaches the checkout');
  const a = await go('/want', { today: 260, monthly: 200 }), one = st.db.sessions.cs_test_1; assert.equal(a.checkout, one.url); assert.equal(one.amount_total, 26000); assert.equal(one.monthly, 20000); assert.equal(one.metadata.cart, 'web:1 page:2'); assert.equal(one.customer_email, lead('plumber').email);
  assert.match((await p.get('/paid')).headers.get('location'), /\/buy$/, 'coming back without paying changes nothing');
  await go('/cart', { key: 'logo', on: true }); await go('/want', { today: 360, monthly: 200 }); assert.equal(one.status, 'expired', 'the old total can no longer be paid'); assert.equal(st.db.sessions.cs_test_2.amount_total, 36000); assert.equal(st.db.prices.length, 3, 'each price is made once');
  st.db.extra = 500; assert.equal((await go('/want', { today: 360, monthly: 200 })).status, 502, 'a total that differs from the screen is refused'); assert.equal(st.db.sessions.cs_test_3.status, 'expired'); st.db.extra = 0;
  await go('/want', { today: 360, monthly: 200 }); st.bank('cs_test_4'); assert.match(await (await p.get('/paid')).text(), /Your bank payment of \$360 is on its way/); const twice = await go('/want', { today: 360, monthly: 200 }); assert.ok(twice.ok && !twice.checkout, 'no second bill while the bank works'); await wait(500); assert.ok(!/New sale: Marlin|Bank payment on its way/.test(mails(s.log()) + s.log()));
  st.pay('cs_test_4'); const done = await (await p.get('/paid')).text(); assert.match(done, /Paid today: \$360\. Then \$200 a month/); await wait(500); assert.match(mails(s.log()) + s.log(), /New sale: Marlin Plumbing/); assert.match(mails(s.log()) + s.log(), /You are all set, /); assert.match(mails(s.log()) + s.log(), /Paid today: \$360\s+Then every month: \$200/);
  const again = await go('/want', { today: 360, monthly: 200 }); assert.ok(again.ok && !again.checkout, 'nobody pays twice'); assert.equal((await go('/pages', { op: 'add', name: 'Events' })).status, 409); assert.equal(Object.keys(st.db.sessions).length, 4); st.close();
});
test('paying on our own page, and the order is what Stripe says was paid', async () => {
  const st = fakeStripe(8796), s = await up(8814, { STRIPE_KEY: 'sk_test_x', STRIPE_PUBLIC_KEY: 'pk_test_x', STRIPE_API: 'http://localhost:8796', STRIPE_JS: 'http://localhost:8796/stripe.js' });
  const make = async () => { const p = await s.open((await s.post(lead('plumber', { addons: [] }))).url); await p.until(/id="ccg-owner"/); return { p, go: (path, d) => fetch(p.base + path, { method: 'POST', headers: p.h, body: JSON.stringify(d) }).then(r => r.json()) }; };
  const a = await make(); await a.go('/pages', { op: 'add', name: 'Prices' }); const w = await a.go('/want', { today: 230, monthly: 200 }), one = st.db.sessions.cs_test_1; assert.equal(w.form, one.client_secret); assert.ok(!w.checkout); assert.match(one.return_url, /\/paid$/); assert.match(one.metadata.pages, /^Home, .*, Prices$/);
  assert.match((await a.p.get('/buy')).headers.get('content-security-policy'), /js\.stripe\.com/); assert.ok(!/stripe/.test((await a.p.get('/')).headers.get('content-security-policy')));
  await a.go('/pages', { op: 'add', name: 'Sneaky' }); st.pay('cs_test_1'); assert.match(await (await a.p.get('/paid')).text(), /Paid today: \$230/); const after = await (await a.p.get('/')).text(); assert.ok(!after.includes('Sneaky'), 'only what was on the bill gets built'); assert.match(after, /Prices/);
  // The short form after paying: only what they bought, kept as they type, files in their own folder, one email to us.
  const form = await (await a.p.get('/setup')).text(); assert.match(form, /Your web address/); assert.ok(!/Lead finder|Your business cards|Your logo<\/h2>/.test(form), 'only what they bought'); assert.match(form, new RegExp('name="phone"[^>]*value="' + (lead('plumber').phone || '')));
  assert.ok((await a.go('/setup', { hours: 'Mon to Fri\n9 to 5', domain: '<b>marlin.com', card_name: 'nope', junk: 'x' })).ok); const kept = await (await a.p.get('/setup')).text(); assert.match(kept, /9 to 5/); assert.ok(!/<b>marlin|nope/.test(kept)); const sale = () => /\/order\?a=(\w+)/.exec(mails(s.log()) + s.log())?.[1], order = async (a1 = sale()) => { const r = await fetch(`${a.p.base}/order?a=${a1}`); return [r.status, await r.text()]; }; await wait(500); assert.equal((await order('nope'))[0], 403); assert.match((await order())[1], /Still filling in[^]*9 to 5/);
  const up1 = (kind, type = 'image/png', h = a.p.h) => fetch(`${a.p.base}/setup/file?kind=${kind}&name=../van.png`, { method: 'PUT', headers: { ...h, 'content-type': type }, body: readFileSync(new URL('../assets/made-up/ricos.png', import.meta.url)) }), f1 = await (await up1('photo')).json(); assert.ok(f1.ok, JSON.stringify(f1));
  assert.equal((await up1('photo', 'text/html')).status, 415); assert.equal((await up1('idea')).status, 400); assert.notEqual((await up1('photo', 'image/png', {})).status, 200, 'only the owner can add files');
  const id1 = /data-id="(\w+)"/.exec(f1.html)[1]; assert.ok((await a.p.get(`/media/up-${id1}`)).ok); assert.equal((await fetch(`${a.p.base}/media/up-${id1}`)).status, 404, 'private');
  assert.ok((await a.go('/setup', { hours: 'Daily', done: true })).ok); await wait(500); assert.equal((mails(s.log()) + s.log()).split('Ready to build').length, 1, 'no extra email'); { const [, o] = await order(); assert.match(o, /Finished the form/); assert.match(o, /due by/); assert.match(o, /van\.png/); assert.match(o, /Daily/); assert.equal((await fetch(`${a.p.base}/media/up-${id1}?a=${sale()}`)).status, 200); } assert.match(await (await a.p.get('/setup')).text(), /within 72 hours<span data-due>, by /); assert.match(await (await a.p.get('/setup')).text(), /class="got" tabindex="-1"><h2>We got your answers/);
  assert.ok((await a.go('/setup/remove', { id: id1 })).ok); assert.equal((await a.p.get(`/media/up-${id1}`)).status, 404); const u0 = await make(); assert.equal((await u0.go('/setup', { hours: 'x' })).ok, false, 'not before paying');
  const b = await make(); await b.go('/want', { today: 200, monthly: 200 }); st.db.swap = [{ n: 3, p: { id: 'price_other' } }]; st.pay('cs_test_2'); await b.p.get('/paid'); await wait(500); assert.match(mails(s.log()) + s.log(), /Check this order: Marlin Plumbing/); st.close();
  const st2 = fakeStripe(8795), s2 = await up(8815, { STRIPE_KEY: 'sk_test_x', STRIPE_API: 'http://localhost:8795', MAIL_FAILS: '2' }), p = await s2.open((await s2.post(lead('plumber', { addons: [] }))).url); await p.until(/id="ccg-owner"/);
  await fetch(p.base + '/want', { method: 'POST', headers: p.h, body: '{"today":200,"monthly":200}' }); st2.pay('cs_test_1'); await p.get('/paid'); const all = () => mails(s2.log()) + s2.log(); await wait(300); assert.ok(!/New sale: Marlin/.test(all())); await wait(9000);
  assert.match(all(), /New sale: Marlin/, 'a failed email is tried again'); assert.match(all(), /You are all set, /); const n = all().length; await p.get('/paid'); await wait(1500); assert.equal(all().split('You are all set, ').length, all().slice(0, n).split('You are all set, ').length, 'and sent once'); st2.close();
});
test('without a Stripe key nobody sees a wrong total', async () => {
  const s = await up(8813, { CHECKOUT_URL: 'https://buy.stripe.com/test_x', STRIPE_KEY: 'sk_live_wrong_place' }), p = await s.open((await s.post(lead('plumber'))).url); await p.until(/id="ccg-owner"/); const go = (path, d) => fetch(p.base + path, { method: 'POST', headers: p.h, body: JSON.stringify(d) }).then(r => r.json());
  assert.match((await go('/want', { today: 200, monthly: 200 })).checkout, /^https:\/\/buy\.stripe\.com\/test_x\?client_reference_id=/); await go('/pages', { op: 'add', name: 'Prices' }); assert.match(await (await p.get('/buy')).text(), /You pay nothing now/);
  const r = await go('/want', { today: 230, monthly: 200 }); assert.ok(r.ok && !r.checkout); await wait(500); assert.match(mails(s.log()) + s.log(), /Today: \$230\. Then \$200 a month/);
});
test('spending cap and request limits', async () => {
  const s = await up(8804, { MONTHLY_CAP_USD: '0.3', PER_VISITOR_DAY: '2' }), a = await s.open((await s.post(lead('realtor'))).url); await a.until(/id="ccg-owner"/);
  const b = await s.open((await s.post(lead('realtor'))).url); await b.until(/final look/); await wait(500); assert.match(mails(s.log()) + s.log(), /spending cap is reached/);
  assert.equal((await s.post(lead('realtor'))).status, 429); assert.equal((await s.post({ business: 'x' })).status, 400);
});
test('expiry', async () => {
  const s = await up(8805, { KEEP_DAYS: '0.00007', DELETE_DAYS: '0.00016' }), p = await s.open((await s.post(lead('movers'))).url); await p.until(/id="ccg-owner"/); await wait(6500);
  const e = await p.get('/'); assert.equal(e.status, 410); assert.match(await e.text(), /Get this website/); await wait(9000); assert.equal((await p.get('/')).status, 404, 'erased');
});
test('last-day reminder: once, never to buyers, and it can be stopped', async () => {
  const st = fakeStripe(8794), s = await up(8816, { KEEP_DAYS: '1.0001', STRIPE_KEY: 'sk_test_x', STRIPE_API: 'http://localhost:8794' }), all = () => mails(s.log()) + s.log(), n = () => new Set(all().match(/Last day of your free preview for [^\n"]+/g) || []).size;
  const buyer = await s.open((await s.post(lead('spa'))).url); await buyer.until(/id="ccg-owner"/); await fetch(buyer.base + '/want', { method: 'POST', headers: buyer.h, body: '{"today":200,"monthly":200}' }); st.pay('cs_test_1'); await buyer.get('/paid');
  const p = await s.open((await s.post(lead('plumber'))).url); await p.until(/id="ccg-owner"/); await wait(16_000);
  assert.match(all(), /Last day of your free preview for Marlin Plumbing/); assert.ok(!/Last day of your free preview for Solana/.test(all()), 'they already bought'); assert.match(all(), /Mailing address goes here/); assert.equal(n(), 1);
  const stop = /\/stop\/[a-z0-9]{24}/.exec(all())[0]; assert.match(await (await fetch(s.o + stop)).text(), /Stop reminders\?/); assert.match(await (await fetch(s.o + stop, { method: 'POST', body: 'List-Unsubscribe=One-Click' })).text(), /Done/);
  const again = await s.open((await s.post(lead('plumber', { business: 'Second Try' }))).url); await again.until(/id="ccg-owner"/); await wait(16_000); assert.ok(!/Last day of your free preview for Second Try/.test(all()), 'stopped'); st.close();
});
test('refuses to run half set up, and hides internal routes', async () => {
  const s = await up(8806, { DEV: '0', TURNSTILE_SECRET: '' }); assert.notEqual((await fetch(s.o + '/start', { method: 'POST', body: JSON.stringify(lead('spa')) })).status, 200);
});
test('live Google info', async () => {
  const s = await up(8807, { PLACES_BASE: 'http://localhost:8799', GOOGLE_VIEWS_DAY: '3', GOOGLE_PHOTOS_DAY: '4', GOOGLE_SEARCHES_DAY: '1' }); const q = await (await fetch(s.o + '/places?q=marlin&s=abcdefgh1')).json(); assert.deepEqual(q.places[0], { placeId: 'FAKE_place_0001', name: 'Marlin Plumbing', where: 'Hialeah, FL, USA', trade: 'Plumbing' });
  const p = await s.open((await s.post(lead('plumber', { placeId: q.places[0].placeId }))).url), page = await p.until(/id="ccg-owner"/); assert.ok(!page.includes('Test Person') && page.includes('data-google'));
  const g = await (await p.get('/google?n=6')).json(); assert.equal(g.photos.length, 3, 'only photos the business posted'); assert.equal(g.rating, 4.6); 
  assert.equal((await fetch(s.o + '/places?q=marlin&s=abcdefgh2')).status, 503, 'search stops at its daily limit');
  assert.equal((await (await p.get('/google?n=6')).json()).photos.length, 1, 'only the photos still free today'); const last = await (await p.get('/google?n=6')).json(); assert.equal(last.photos.length, 0); assert.equal(last.rating, 4.6);
  assert.equal((await p.get('/google?n=6')).status, 404, 'lookups stop at their daily limit'); await wait(300); assert.match(mails(s.log()) + s.log(), /reached today's free limit/);
});
test('works fully without a Google key', async () => {
  const s = await up(8808, { GOOGLE_PLACES_KEY: '' }), q = await fetch(s.o + '/places?q=marlin&s=abcdefgh1'); assert.equal(q.status, 503); assert.equal((await q.json()).error, 'not_configured');
  for (const placeId of ['', 'FAKE_place_0001']) { // the second was picked while a key existed
    const p = await s.open((await s.post(lead('plumber', { placeId }))).url), page = await p.until(/id="ccg-owner"/);
    assert.ok(!/ccgGoogle\s*=|Google Maps|data-google/.test(page), 'no trace of Google on the page'); assert.match(page, /_a\/stock\/plumb/); assert.equal((await p.get('/google?n=6')).status, 404);
  }
});
test('test mode: password, own address, all email to us', async () => {
  const s = await up(8809, { DEV: '0', TEST: '1', APPROVE_FIRST: '10', ANTHROPIC_API_KEY: 'x', TEST_PASSWORD: 'open sesame' }), send = o => fetch(s.o + '/test/start', { method: 'POST', body: JSON.stringify(o) }), l = lead('spa');
  const page = await (await fetch(s.o + '/test')).text(); assert.match(page, /Test password/);
  const ask = { password: 'open sesame', business: l.business, industry: 'Beauty or spa', city: 'Doral, FL', colors: 'red and green', sample: l.sample };
  assert.equal((await send({ ...ask, password: 'wrong' })).status, 403); assert.equal((await fetch(s.o + '/start', { method: 'POST', body: JSON.stringify(l) })).status, 404, 'the website route is closed');
  assert.equal((await fetch(s.o + '/')).status, 404);
  for (let i = 0; i < 4; i++) { const r = await (await send(ask)).json(); assert.ok(r.ok, r.error); assert.ok(r.url.startsWith(s.o + '/p/')); if (!i) { const p = await s.open(r.url), h = await p.until(/id="ccg-owner"/); assert.match(h, /src="\/p\/[^"]*_a\/stock|_a\/stock/); } }
  // A logo and photos come along, and its colors lead.
  const id = 'test-0123456789abcdef', put = (n, h = {}) => fetch(`${s.o}/test/upload?id=${id}&n=${n}`, { method: 'PUT', headers: { 'content-type': 'image/png', 'x-test-password': 'open sesame', ...h }, body: readFileSync(new URL('../assets/made-up/ricos.png', import.meta.url)) });
  assert.equal((await put('logo', { 'x-test-password': 'no' })).status, 403); assert.equal((await put('../x')).status, 400); assert.equal((await put('logo', { 'content-type': 'text/html' })).status, 400);
  const logo = await (await put('logo')).json(), pic = await (await put('photo-0')).json(); assert.ok(logo.ok && pic.ok);
  const w = await s.open((await (await send({ ...ask, id, logo: { key: logo.key, type: 'image/png' }, media: [{ key: pic.key, type: 'image/png' }, { key: 'leads/someone-else/a.png', type: 'image/png' }] })).json()).url), page2 = await w.until(/id="ccg-owner"/);
  assert.match(page2, /media\/logo/); assert.match(page2, /media\/0/); assert.ok(!/media\/1/.test(page2)); assert.ok((await w.get('/media/logo?w=480')).ok); const acc = /--accent:(#\w+)/.exec(page2)[1]; assert.ok(parseInt(acc.slice(1, 3), 16) > parseInt(acc.slice(3, 5), 16) + 80, 'red leads: ' + acc);
  await wait(500); const m = mails(s.log()) + s.log(); assert.match(m, /Your website preview for Solana/); assert.ok(!m.includes(l.email)); assert.match(m, /clickcreategrow@gmail\.com/);
  const off = await up(8810, { DEV: '0', TEST: '1', ANTHROPIC_API_KEY: 'x', TEST_PASSWORD: '' }); assert.equal((await fetch(off.o + '/test/start', { method: 'POST', body: JSON.stringify(ask) })).status, 503);
});
test('test version: an order counted as paid builds the full site with the changes, and flags the rest', async () => {
  const plan = (requests, o = {}) => JSON.stringify({ requests, words: [], services: [], colors: { change: false, brand: '', second: '', page: 'same' }, letters: '', layout: [], top_form: 'same', list_first: false, spanish: false, corners: 'same', order: [], hide: [], photos: [], only_their_photos: false, sections: [], embeds: [], forms: [], links: [], phone: '', hours: [], address: '', pages: [], page_wishes: [], ...o });
  const piece = (n, id, words) => ({ n, state: 'made', tell: '', edits: [{ page: 'Home', how: 'after', at: 'p-hero', html: `<section class="f-p" id="m-${id}"><div class="wrap"><h2>${words}</h2></div></section>` }], css: '', js: '', tests: [{ page: 'Home', device: 'both', click: [], expect: 'visible', selector: `#m-${id}`, value: '' }], look_at: [] });
  const run = async (port, SAMPLE_PLAN, vars = {}) => {
    const s = await up(port, { SAMPLE_PLAN, ...vars }), l = lead('plumber'), p = await s.open((await s.post(l)).url); await p.until(/id="ccg-owner"/); const post = (path, d) => fetch(p.base + path, { method: 'POST', headers: p.h, body: d ? JSON.stringify(d) : undefined, redirect: 'manual' });
    return { s, p, post, admin: async () => /\/order\?a=(\w+)/.exec(mails(s.log()))?.[1], page: async (path, h = p.h) => (await fetch(p.base + path, { headers: h, redirect: 'manual' })).text() };
  };
  const till = async (f, re, ms = 25000) => { const t = Date.now(); let x = ''; while (Date.now() - t < ms) { x = await f(); if (re.test(x)) return x; await wait(400); } assert.fail(`${re} never came: ${x.replace(/<(style|svg)[^]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ').slice(0, 800)}`); };
  await Promise.all([(async () => {
    const a = await run(8821, plan([{ asked: 'new headline', answer: 'done', steps: ['words:headline', 'spanish'], note: '' }, { asked: 'a part for veterans', answer: 'custom', steps: [], note: '' }, { asked: 'a live chat', answer: 'custom', steps: [], note: '' }], { words: [{ path: 'headline', text: 'Your drains done right' }], spanish: true }), { STRIPE_KEY: 'sk_test_x', STRIPE_PUBLIC_KEY: 'pk_test_x', SAMPLE_SHOT: '1', SAMPLE_MAKE: JSON.stringify({ pieces: [piece(1, 'vets', 'Veterans, call us first'), { ...piece(2, 'chat', 'Text us'), state: 'close', tell: 'There is a button to text you, nobody answers by itself.' }, piece(3, 'later', 'A later change')] }) });
    await a.post('/change', { text: 'Headline should say Your drains done right' }); assert.match(await a.page('/buy'), /Pretend I paid/); assert.equal((await fetch(a.p.base + '/test-paid', { method: 'POST' })).status, 403, 'only the owner'); assert.match((await a.post('/test-paid')).headers.get('location'), /\/paid$/);
    await wait(600); assert.match(mails(a.s.log()), /TEST ORDER/); const k = await a.admin(); assert.ok(k); assert.match(await a.page(`/order?a=${k}`), /Test order\. No money was paid/); assert.match(await a.page('/site/'), /still being built/);
    assert.ok((await (await a.post('/setup', { hours: 'Mon to Fri 9 to 6', done: true })).json()).ok); const o = await till(() => a.page(`/order?a=${k}`), /Built and sent to them/); assert.match(o, />Done<\/dt><dd>new headline/); assert.match(o, />Done<\/dt><dd>a part for veterans/); assert.match(o, /Done another way<\/dt><dd>a live chat<small[^>]*>There is a button/); assert.match(mails(a.s.log()), /Done a different way[^]*a live chat: There is a button/);
    const home = await a.page('/site/'); assert.match(home.replace(/<[^>]+>/g, ''), /Your drains done right/); assert.ok(!/Preview built for|ccg-owner/.test(home)); assert.match(home, /noindex/); const es = await a.page('/site/es/'); assert.match(es, /<html lang="es">/); assert.match(es, /\(es\)/); assert.match(home, /id="m-vets"/); assert.match(es, /Veterans, call us first \(es\)/); assert.match(await a.page('/site/es/services/'), /lang="en">English/); const list = /href="([^"]*\/site\/services\/)"/.exec(home)?.[1]; assert.ok(list, 'links to its pages'); assert.equal((await fetch(a.s.o + list, { headers: a.p.h })).status, 200); assert.match(mails(a.s.log()), /\/site\//, 'the ready email'); assert.equal((await fetch(a.p.base + '/site/nope/', { headers: a.p.h })).status, 404); assert.equal((await fetch(a.p.base + '/draft/nope/', { headers: a.p.h })).status, 404);
    const fix = new URLSearchParams({ what: 'A later change' }); assert.equal((await fetch(`${a.p.base}/order?a=${k}&do=fix`, { method: 'POST', body: fix, headers: { origin: 'null' }, redirect: 'manual' })).status, 303); assert.ok(!/still being built/.test(await a.page('/site/')), 'their site stays up meanwhile'); await till(() => a.page(`/order?a=${k}`), />Done<\/dt><dd>A later change/); const now = await a.page('/site/es/'); assert.match(now, /A later change \(es\)/); assert.match(now, /id="m-vets"/);
  })(), (async () => {
    const b = await run(8822, plan([{ asked: 'online booking', answer: 'custom', steps: [], note: 'Needs a booking system.' }]), { SAMPLE_NEEDS: JSON.stringify({ needs: [{ about: 'my insta post', question: 'Which post should we show? Paste its link.', kind: 'other' }, { about: 'x', question: 'What is your Instagram password?', kind: 'other' }, { about: 'tell my story', question: "What is your mother's story?", kind: 'their_story' }] }), STRIPE_KEY: 'sk_test_x', STRIPE_PUBLIC_KEY: 'pk_test_x' });
    await b.post('/change', { text: 'add online booking, and my insta post' }); await b.post('/test-paid'); await wait(500); const k = await b.admin(); { const f = await b.page('/setup'); assert.match(f, /name="need_1"/); assert.match(f, /Which post should we show/); assert.ok(!/name="need_2"|password/.test(f.replace('never need a password', ''))); assert.match(f, /What is your mother.{1,6}s story/); assert.ok(!/How did your business start/.test(f), 'asked once'); }
    { const j = await (await b.post('/setup', { social_ig: '@marlin.plumbing', social_fb: 'Marlin Plumbing Miami', social_more: 'https://www.tiktok.com/@marlin?_t=1', story: 'My mother fixed the first pipe in 1998.', need_1: 'The one with the red van', need_9: 'x' })).json(); assert.match(j.opens.social_ig, /instagram\.com\/marlin\.plumbing/); assert.match(j.opens.social_fb, /copy the link/); assert.match(await b.page(`/order?a=${k}`), /The one with the red van/); }
    await b.post('/setup', { done: true }); const o = await till(() => b.page(`/order?a=${k}`), /1 thing needs a person/); assert.match(o, /Not done<\/dt><dd>online booking<small[^>]*>We tried 4 times/); { const h = await b.page('/site/'); assert.match(h, /aria-label="Instagram"/); assert.match(h, /aria-label="TikTok"/); assert.ok(!/aria-label="Facebook"/.test(h)); assert.match(h, /My mother fixed the first pipe in 1998/); assert.match(o, /Your Facebook page/); } assert.match(mails(b.s.log()), /Needs you: /); assert.match(o, /Tell them it is ready/);
    assert.equal((await fetch(`${b.p.base}/order?a=${k}&do=send`, { method: 'POST', headers: { origin: 'null' }, redirect: 'manual' })).status, 303, 'the private page hides its address, its buttons still work'); assert.equal((await fetch(`${b.p.base}/order?a=wrong&do=send`, { method: 'POST', headers: { origin: 'null' } })).status, 403); assert.match(await b.page(`/order?a=${k}`), /Built\. 1 thing|sent to them/);
  })(), (async () => {
    const c = await run(8823, plan([]), { STRIPE_KEY: 'sk_live_x', STRIPE_PUBLIC_KEY: 'pk_live_x' }); assert.ok(!/Pretend I paid/.test(await c.page('/buy')), 'never with live payments'); assert.equal((await c.post('/test-paid')).status, 404);
  })()]);
});
test('a paid plan that stops: we hear about it, once each, and the site stays up', async () => {
  const st = fakeStripe(8789), s = await up(8826, { STRIPE_KEY: 'sk_test_x', STRIPE_PUBLIC_KEY: 'pk_test_x', STRIPE_API: 'http://localhost:8789', STRIPE_JS: 'http://localhost:8789/stripe.js', PLAN_CHECK_MS: '1500' }), p = await s.open((await s.post(lead('plumber', { addons: [] }))).url); await p.until(/id="ccg-owner"/);
  const c = (await (await fetch(p.base + '/buy', { headers: p.h })).text()), got = async w => (await fetch(p.base + '/want', { method: 'POST', headers: p.h, body: JSON.stringify(w) })).json(), x = await got({ today: 200, monthly: 200 }); assert.ok(x.ok, c.slice(0, 200)); st.pay(Object.keys(st.db.sessions).at(-1)); await fetch(p.base + '/paid', { headers: p.h });
  const n = t => mails(s.log()).split('<title>' + t).length - 1, till = async t => { for (let i = 0; i < 50 && !n(t); i++) await wait(300); assert.ok(n(t), `${t}: ${s.log().slice(-1500)}`); };
  st.db.plan = { status: 'past_due' }; await till('Payment keeps failing'); st.db.plan = { status: 'active', cancel_at: Date.UTC(2027, 1, 10, 17) / 1000 }; await till('Plan ends February 10'); await wait(3500); st.db.plan = { status: 'canceled', cancellation_details: { reason: 'cancellation_requested' } }; await till('Plan ended'); await wait(3500);
  for (const t of ['Payment keeps failing', 'Plan ends', 'Plan ended']) assert.equal(n(t), 1, `${t} once`); assert.equal((await fetch(p.base + '/', { headers: p.h })).status, 200); st.close();
});
const res = await Promise.all(T.filter(t => !process.argv[2] || t[0].includes(process.argv[2])).map(async ([n, f]) => { try { await f(); return `ok   ${n}`; } catch (e) { return `FAIL ${n}\n     ${e.message.slice(0, 900)}`; } }));
console.log(res.join('\n')); for (const p of procs) try { process.kill(-p.pid); } catch {} process.exit(res.some(x => x.startsWith('FAIL')) ? 1 : 0);
