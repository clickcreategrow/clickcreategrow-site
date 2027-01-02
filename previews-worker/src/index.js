// clickcreategrow-previews: one Worker that builds, hosts and emails every website preview.
//   Site form -> /start -> a Preview object per request (builds even if the visitor leaves) -> name-abc123.clickcreategrow.com
// The Ledger object counts spending and requests across all previews.
import { DurableObject } from 'cloudflare:workers';
import { makeBrief, validLead, slugify, pageSlug } from './brief.js';
import { knownText, tidy } from './check.js';
import { getAi } from './ai.js';
import { readSite } from './reader.js';
import { safeSpec, normalize, audit, setPath, useSafe, sweep, written, headings } from './spec.js';
import { tooMany, context, renderPage, findPage } from './render.js';
import { liveParts } from './live.js';
import { nearby } from './near.js';
import { chooseLook, readLogo, useLogo, guideKey, shufflePhotos } from './looks.js';
import { livePage, ownerBox, notePage, approvePage, expiredPage, askList, stopPage, plainPage } from './pages.js';
import { orderPage } from './order.js';
import { mailReady, mailOwner, mailPaid, mailNew, mailSale, mailLive, mailLastDay, mailVisitor, mailChanged, mailReport, monthAfter } from './email.js';
import { cleanHost, ownable, customerHost, LOOK, GIVE_UP } from './domain.js';
import { boxOf, cleanBox, lookMx } from './mailbox.js';
import { aiOn, typeOf, cleanFile, PARTS, MOST, BIG, folder, findFile, pagesOf, pageName, sitemap, handBar, dress, requestPage, homeDue, theirSite } from './hand.js';
import { dayOf, person, cameFrom, TAPS, nextFirst, period, sum } from './report.js';
import { askPage, leftOf } from './ask.js';
import { testPage } from './testpage.js';
import { deskPage, signPage, readDesk, DESK_ID } from './desk.js';
import { TRADES, sitePages } from './trades.js';
import { cartFor, cartJson, buyPage, addPage, donePage, shell } from './buy.js';
import { socials, samePage } from './social.js';
import { readMessage, MAIL, KEEP, TRIES as AGAIN } from './messages.js';
import { answers, cleanAnswers, opens, canUpload, fileList, doneBy, onHold, editDue, FILE_KINDS } from './setup.js';
import { item, dollars, sellable, sampleCart, buildPrice, agreeText, termsText, addable, addCart, pickOne, MOST_PRICE } from './prices.js';
import { compareSite, compareStripe } from './price-check.js';
import { planPrompt, carryOut, score, wordsOf, settingsOf, prove, wrong } from './changes.js';
import { makeAll, makePrompt, CATCH } from './maker.js';
import { browse } from './browse.js';
import { FRAMES } from './parts.js';
import { phrases, toSpanish, translate } from './spanish.js';
import { cleanOrder, siteBrief, siteKnown, normalizeSite, siteLines, auditSite, setLine, dropLines, safeSite, siteContext, siteFiles, drawPage, rootFiles, lostPage, inspect, homeOf } from './site.js';
import { stripeOn, openCheckout, closeCheckout, readCheckout, readPlan, compareOrder, publicKey, scriptUrl, policy, startPlan } from './stripe.js';
import { TRADE_LIST } from './trade-list.js';
import { MADE_UP } from './made-up.js';
import { SAMPLE_NAMES, samplePage } from './samples.js';
import { searchPlaces, liveInfo } from './google.js';

const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } });
// A finished site may also show the owner's own video or booking page (parts.js).
const siteHtml = (s, status, h = {}) => { const x = html(s, status, h); x.headers.set('content-security-policy', `${x.headers.get('content-security-policy')}; frame-src ${FRAMES.join(' ')}; connect-src 'self'`); return x; };
const html = (s, status = 200, h = {}) => new Response(s, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'self'; img-src 'self' data: blob: https://*.googleusercontent.com https://*.ggpht.com; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'self' https://clickcreategrow.com https://*.clickcreategrow.com https://*.clickcreategrow-site.pages.dev; base-uri 'none'; form-action 'self'", ...h } });
const token = (n = 24) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 30]).join('');
const DAY = 86400_000, SLUG = /^[a-z0-9-]{1,36}-[a-z0-9]{6}$/;
const ledger = env => env.LEDGER.get(env.LEDGER.idFromName('main'));
const same = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export default {
  async fetch(request, env) {
    const u = new URL(request.url), dev = env.DEV === '1', test = env.TEST === '1' && u.hostname !== 'previews';
    if (u.pathname.startsWith('/_a/')) return asset(u.pathname, env);
    const own = customerHost(request, u, env); if (own) return ownAddress(request, env, u, own);
    // "Unsubscribe" in the reminder. Opening it changes nothing, because email apps open links by themselves; the button does, and so does the one in Gmail.
    const stop = /^\/stop\/([a-z0-9]{24})$/.exec(u.pathname)?.[1]; if (stop) { if (request.method === 'POST') await ledger(env).stop(stop); return html(stopPage(request.method === 'POST')); }
    // Only the main site can start a preview: "previews" is the service-binding host, not a public address.
    if (u.pathname === '/start' && (u.hostname === 'previews' || dev)) return request.method === 'POST' ? start(request, env, u) : json({ ok: false }, 405);
    if (u.pathname === '/places' && (u.hostname === 'previews' || dev)) return places(request, env, u);
    // Test mode: a password-protected page on the Worker's own address, with previews at /p/name. Nothing on the website is involved.
    if (test && u.pathname === '/test') return html(testPage(aiOn(env)));
    if (test && u.pathname === '/test/start') return request.method === 'POST' ? startTest(request, env, u) : json({ ok: false }, 405);
    if (test && u.pathname === '/test/upload') return request.method === 'PUT' ? uploadTest(request, env, u) : json({ ok: false }, 405);
    // Every kind of email, made from one of the sample previews and sent to our own inbox only, at most every ten minutes: /test/email?p=slug
    if (test && u.pathname === '/test/email') {
      const slug = /^[a-z0-9-]{3,80}$/.exec(u.searchParams.get('p') || '')?.[0]; if (!slug) return json({ ok: false }, 400);
      if (!await ledger(env).once('email', 600_000)) return html(notePage('Already sent', 'Look in the business inbox. You can send more in ten minutes.'));
      const sent = await env.PREVIEW.get(env.PREVIEW.idFromName(slug)).samples(); return sent ? html(notePage('Sent', `They are in the business inbox. ${sent}`)) : json({ ok: false }, 404);
    }
    if ((test || dev) && u.pathname.startsWith('/test/look/')) {
      const m = /^\/test\/look\/([a-z-]+)(\/.*)?$/.exec(u.pathname), base = `/test/look/${m?.[1]}`; if (!SAMPLE_NAMES.includes(m?.[1])) return json({ names: SAMPLE_NAMES }, 404);
      if (m[2]?.startsWith('/_a/')) return asset(m[2], env); const own = /^\/media\/(\d|logo)$/.exec(m[2] || ''); if (own && m[1] === 'swift') return asset(`/_a/swift/${own[1]}${own[1] !== 'logo' && +u.searchParams.get('w') <= 800 ? '-s' : ''}.webp`, env); if (m[2] && m[2] !== '/') return Response.redirect(u.origin + base, 302);
      return html(samplePage(m[1], await (await env.ASSETS.fetch('https://a/cities.json')).json(), base, /^\d{1,3}$/.exec(u.searchParams.get('n') || '')?.[0]));
    }
    // Is the browser check itself working? Opens one sample on a phone with one test that has to pass and one that has to fail. No AI. At most every ten minutes.
    if (test && u.pathname === '/test/browser') {
      if (!await ledger(env).once('browser', 600_000)) return json({ ok: false, why: 'Once every ten minutes.' }, 429); const t = (i, expect, selector, click = [], value = '') => ({ i, expect, selector, click, value }), at = Date.now();
      const x = await browse(env, { url: `${u.origin}/test/look/kitchen`, device: u.searchParams.get('d') === 'computer' ? 'computer' : 'phone', tests: [t('good', 'visible', 'h1'), t('press', 'hidden', '.fold summary', ['.fold summary']), t('bad', 'text', 'h1', [], 'not there')], keep: u.searchParams.has('all') ? null : ['#p-about'] });
      return !x ? json({ ok: false }) : html(`<pre>${JSON.stringify({ ms: Date.now() - at, ...x.probe, pics: x.pics.map(p => [p.label, p.data.length]) }, null, 1).replace(/</g, '&lt;')}</pre>${x.pics.map(p => `<img src="data:${p.type};base64,${p.data}">`).join('<hr>')}`);
    }
    if (test && u.pathname.startsWith('/test/made-up/')) return startMadeUp(env, u);
    if (test && u.pathname === '/test/prices') return json({ site: compareSite(await (await fetch('https://clickcreategrow.com/')).text()), stripe: await compareStripe(env).then(x => x || 'No Stripe key yet') });
    if (test && u.pathname === '/test/trades') return checkTrades(env, u);
    if (/^\/new(\/|$)/.test(u.pathname) && (test || dev || u.hostname === `office.${env.ROOT_DOMAIN}`)) return desk(request, env, u, test || dev);
    let slug = u.hostname.split('.')[0], base = '', path = u.pathname;
    if (dev || test) { const m = /^\/p\/([a-z0-9-]+)(\/.*)?$/.exec(path); if (!m) return json({ ok: false }, 404); slug = m[1]; base = '/p/' + slug; path = m[2] || '/'; }
    if (!SLUG.test(slug)) return dev || test ? json({ ok: false }, 404) : fetch(request); // www and other real subdomains pass straight through
    if (path.startsWith('/_a/')) return asset(path, env);
    const h = new Headers(request.headers); h.set('x-base', base); h.set('x-path', path); h.delete('x-own');
    return await toPreview(request, env, slug, h) || html(notePage('That did not go through', 'Go back, load the page again and give it another try.'), 503);
  },
};
// Right after an update the preview's own machine restarts, and the first request can hit that moment. Looking at a page is simply asked again.
async function toPreview(request, env, slug, h) {
  const go = x => env.PREVIEW.get(env.PREVIEW.idFromName(slug)).fetch(new Request(x, { headers: h, redirect: 'manual' })), again = request.method === 'GET' ? request.clone() : null;
  try { return await go(request); } catch (e) { console.error('preview', slug, request.method, h.get('x-path'), e?.message); if (again) try { return await go(again); } catch {} return null; }
}
// A customer's own address. Nothing of ours is reachable here, only their finished site.
const homes = new Map();
async function ownAddress(request, env, u, host) {
  const bare = host.replace(/^www\./, ''), pretend = request.headers.has('x-test-host') && u.hostname !== host; let at = homes.get(bare);
  if (!at || at.until < Date.now()) { if (homes.size > 2000) homes.clear(); homes.set(bare, at = { slug: await ledger(env).site(bare), until: Date.now() + (env.DEV === '1' ? 0 : 60_000) }); }
  if (!at.slug) return html(plainPage('Nothing here yet', 'This address is being set up. Please come back soon.'), 404);
  if (host !== bare || u.protocol === 'http:' && !pretend) return Response.redirect(`https://${bare}${u.pathname}${u.search}`, 301);
  const h = new Headers(request.headers); h.set('x-base', ''); h.set('x-path', u.pathname); h.set('x-own', bare);
  return await toPreview(request, env, at.slug, h) || html(plainPage('That did not go through', 'Please load the page again.'), 503);
}
async function asset(path, env) {
  const r = await env.ASSETS.fetch('https://a' + path.replace('/_a', '')), h = new Headers(r.headers);
  if (r.ok) h.set('cache-control', 'public, max-age=31536000, immutable');
  return new Response(r.body, { status: r.status, headers: h });
}

// Business name search for the form. Off until the Google key exists; the form then falls back to typing.
async function places(request, env, u) {
  const q = (u.searchParams.get('q') || '').trim();
  if (!env.GOOGLE_PLACES_KEY) return json({ ok: false, error: 'not_configured' }, 503);
  if (q.length < 3) return json({ ok: true, places: [] });
  if (env.SEARCH_LIMIT && !(await env.SEARCH_LIMIT.limit({ key: request.headers.get('x-visitor-ip') || 'none' })).success) return json({ ok: false, error: 'slow_down' }, 429);
  if (!await ledger(env).google('searches')) return json({ ok: false, error: 'daily_limit' }, 503);
  try { return json({ ok: true, places: await searchPlaces(env, q, u.searchParams.get('s')) }); } catch (e) { console.error('places', e?.message); return json({ ok: false, error: 'search_failed' }, 502); }
}

async function start(request, env, u) {
  const raw = await request.text(); if (raw.length > 64 * 1024) return json({ ok: false, error: 'too_large' }, 413);
  let d; try { d = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad_json' }, 400); }
  if (!validLead(d)) return json({ ok: false, error: 'missing_fields' }, 400);
  const dev = env.DEV === '1', ip = request.headers.get('x-visitor-ip') || '';
  // Refuse to run half set up: no bot check or no AI key means the form keeps its "we'll email you" path.
  if (!dev && (!env.TURNSTILE_SECRET || aiOn(env) && !env.ANTHROPIC_API_KEY)) return json({ ok: false, error: 'not_configured' }, 503);
  if (!dev) {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: String(d.turnstile || ''), ...(ip ? { remoteip: ip } : {}) }) }).then(x => x.json()).catch(() => ({}));
    if (!r.success) return json({ ok: false, error: 'bot_check' }, 403);
  }
  return begin(d, env, ip, dev ? u.origin : '');
}
// What every test route needs first: the keys are set, not too many tries, and the right password.
async function testGate(env, password) {
  if (aiOn(env) && !env.ANTHROPIC_API_KEY || (env.TEST_PASSWORD || '').length < 8) return json({ ok: false, error: 'not_configured' }, 503);
  if (env.SEARCH_LIMIT && !(await env.SEARCH_LIMIT.limit({ key: 'test' })).success) return json({ ok: false, error: 'slow_down' }, 429);
  const ok = same(password, env.TEST_PASSWORD); if (!await ledger(env).attempt(ok)) return json({ ok: false, error: 'slow_down' }, 429);
  return ok ? null : json({ ok: false, error: 'password' }, 403);
}
// Our own page for adding a customer we talked to: /new. Behind a password, and the browser stays signed in for 30 days. Nobody else gets past the
// password box: no link to it anywhere, search engines are told to stay away, and ten wrong tries close the box for 15 minutes.
const deskKey = env => { const p = env.OFFICE_PASSWORD || (env.TEST === '1' || env.DEV === '1' ? env.TEST_PASSWORD : '') || ''; return p.length >= 8 ? p : ''; };
async function deskSign(env, until) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(deskKey(env)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(`office ${until}`)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
async function desk(request, env, u, here) {
  if (!deskKey(env)) return html(notePage('Not set up yet', 'The password for this page is not in Cloudflare.'), 503);
  const [until, sign] = (/(?:^|; )office=(\d+)\.([a-f0-9]{64})/.exec(request.headers.get('cookie') || '') || []).slice(1), inside = +until > Date.now() && same(sign, await deskSign(env, until));
  if (u.pathname === '/new/in' && request.method === 'POST') {
    const ok = same(String((await request.formData().catch(() => new FormData())).get('password') || ''), deskKey(env)); if (!await ledger(env).attempt(ok)) return html(signPage('Too many tries. Wait 15 minutes.'), 429); if (!ok) return html(signPage('That password is not right.'), 403);
    const end = Date.now() + 30 * DAY; return new Response(null, { status: 303, headers: { location: '/new', 'cache-control': 'no-store', 'set-cookie': `office=${end}.${await deskSign(env, end)}; Path=/new; Max-Age=${30 * 86400}; HttpOnly; SameSite=Strict${env.DEV === '1' ? '' : '; Secure'}` } });
  }
  if (!inside) return request.method === 'GET' && u.pathname === '/new' ? html(signPage(), 401) : json({ ok: false, error: 'signed_out' }, 401);
  if (u.pathname === '/new' && request.method === 'GET') return html(deskPage(Object.keys(TRADES).filter(t => !/something else/i.test(t))));
  if (u.pathname === '/new/upload' && request.method === 'PUT') return upload(request, env, u, DESK_ID);
  if (u.pathname !== '/new/add' || request.method !== 'POST') return json({ ok: false }, 404);
  const raw = await request.text(); if (raw.length > 64 * 1024) return json({ ok: false, error: 'too_large' }, 413); let d; try { d = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
  const { lead, error, run, price } = readDesk(d, k => Object.hasOwn(TRADES, k)); if (error || !validLead(lead)) return json({ ok: false, error: error || 'missing_fields' }, 400);
  return begin(lead, env, '', here ? u.origin : '', { run, price });
}
const TEST_ID = /^test-[a-f0-9]{16}$/;
async function uploadTest(request, env, u) {
  const no = await testGate(env, request.headers.get('x-test-password') || ''); if (no) return no;
  return upload(request, env, u, TEST_ID);
}
async function upload(request, env, u, ids) {
  const id = u.searchParams.get('id') || '', n = u.searchParams.get('n') || '', type = request.headers.get('content-type') || '', len = +request.headers.get('content-length') || 0;
  if (!env.MEDIA || !ids.test(id) || !/^(logo|photo-\d)$/.test(n) || !/^image\/(jpeg|png|webp|svg\+xml)$/.test(type) || !len || len > 12 * 1048576) return json({ ok: false, error: 'upload' }, 400);
  const key = `leads/${id}/${n}`; await env.MEDIA.put(key, request.body, { httpMetadata: { contentType: type } }); return json({ ok: true, key });
}
async function startTest(request, env, u) {
  const raw = await request.text(); if (raw.length > 64 * 1024) return json({ ok: false, error: 'too_large' }, 413);
  let d; try { d = JSON.parse(raw); } catch { return json({ ok: false, error: 'bad_json' }, 400); }
  const no = await testGate(env, String(d?.password || '')); if (no) return no;
  const known = Object.hasOwn(TRADES, String(d.industry)), id = TEST_ID.test(d.id) ? d.id : 'test-' + token(16), mine = x => String(x?.key || '').startsWith(`leads/${id}/`), media = (Array.isArray(d.media) ? d.media : []).filter(mine);
  const lead = { id, business: d.business, city: d.city, trade: known ? d.industry : 'Something else', tradeOther: known ? '' : d.industry, about: d.about, colors: d.colors ? { choice: 'I have colors in mind', text: d.colors } : null, photos: media.length ? 'own' : 'stock', media: media.map(x => ({ key: x.key, type: x.type, name: 'photo' })), logo: mine(d.logo) ? { choice: 'Upload', file: { key: d.logo.key, type: d.logo.type } } : null, mediaPermission: true, link: d.link, name: String(d.name || '').trim() || 'Test', email: String(d.email || '').trim() || env.OWNER_EMAIL, phone: d.phone, ...(env.AI_PROVIDER === 'sample' ? { sample: d.sample } : {}) };
  return validLead(lead) ? begin(lead, env, '', u.origin) : json({ ok: false, error: 'missing_fields' }, 400);
}
// What the AI makes of about 1,000 businesses, 20 at a time. The list is fixed and each answer is kept, so it is paid for once per round.
// /test/trades?go=5 asks for up to 5 more groups, /test/trades shows what is there.
const ROUND = 1;
async function checkTrades(env, u) {
  const book = ledger(env), groups = Array.from({ length: Math.ceil(TRADE_LIST.length / 20) }, (_, i) => TRADE_LIST.slice(i * 20, i * 20 + 20)), done = await book.answers(ROUND), failed = [];
  const todo = groups.map((_, i) => i).filter(i => !done[i]).slice(0, Math.min(8, Math.max(0, Math.floor(+u.searchParams.get('go') || 0))));
  if (todo.length && aiOn(env) && env.ANTHROPIC_API_KEY) {
    if (!await book.reserve('trades-check')) return json({ ok: false, error: 'cap' }, 429);
    const ask = async i => { try { const { data, usd } = await getAi(env).pickMany(groups[i]); done[i] = { a: data.answers, usd }; await book.answer(ROUND, i, done[i]); await book.spent(usd); } catch (e) { failed.push(`${i}: ${e?.message}`); if (e?.usd) await book.spent(e.usd); } };
    await ask(todo[0]); await Promise.all(todo.slice(1).map(ask)); // the first one fills the cache the others read from
    await book.release('trades-check');
  }
  const line = (t, x) => x ? `${t} > ${x.label}: ${x.pages.join('/')} [${x.customers[0]}${x.steps ? 's' : ''}${x.map ? 'm' : ''}] ${x.cta} {${x.photos.join(' ')}}` : `${t} > MISSING`;
  return json({ groups: groups.length, done: Object.keys(done).length, usd: +Object.values(done).reduce((a, x) => a + x.usd, 0).toFixed(3), month: await book.total(), failed, lines: groups.flatMap((g, i) => done[i] ? g.map((t, n) => line(t, done[i].a.find(x => x.n === n))) : []) });
}
// Our own check with the real AI: a short fixed list of made-up businesses, each built once and never again, so nobody can run up a bill with it.
async function startMadeUp(env, u) {
  const l = MADE_UP[u.pathname.slice(14)]; if (!l || !aiOn(env) || !env.ANTHROPIC_API_KEY || !env.MEDIA) return json({ ok: false }, 404);
  const { file, photos = [], ...rest } = l, put = async (n, path, type) => { const key = `leads/${l.id}/${n}`; if (!await env.MEDIA.head(key)) { const a = await env.ASSETS.fetch('https://a/' + path); await env.MEDIA.put(key, await a.arrayBuffer(), { httpMetadata: { contentType: type } }); } return { key, type }; };
  const lead = { ...rest, photos: photos.length ? 'google+own' : 'stock', mediaPermission: true, name: 'Test', email: env.OWNER_EMAIL };
  if (file) lead.logo = { choice: 'Upload', file: await put('logo', 'made-up/' + file, 'image/png') };
  lead.media = await Promise.all(photos.map(async (p, n) => ({ ...await put('photo-' + n, `stock/${p}.webp`, 'image/webp'), name: 'photo' })));
  const r = await (await begin(lead, env, '', u.origin)).json(); return r.ok ? Response.redirect(r.url, 302) : json(r, 429);
}
// `at` is set when previews live under /p/name on one address instead of having their own.
// ours: we added this customer ourselves, so the answer is our private page about them and not their preview.
async function begin(d, env, ip, at, ours) {
  const brief = makeBrief(d); if (at && d.sample) brief.sample = d.sample;
  if (!brief.id) return json({ ok: false, error: 'missing_fields' }, 400);
  const fresh = `${slugify(brief.business)}-${token(6)}`, key = token();
  const gate = await ledger(env).admit({ id: brief.id, ip, email: env.TEST === '1' ? brief.id : brief.email.toLowerCase(), slug: fresh, key });
  if (!gate.ok) return json({ ok: false, error: gate.why }, 429);
  const origin = at ? `${at}/p/${gate.slug}` : `https://${gate.slug}.${env.ROOT_DOMAIN}`;
  // Safe to repeat: create() does nothing when the preview is already there.
  const admin = await env.PREVIEW.get(env.PREVIEW.idFromName(gate.slug)).create({ brief, form: { ...d, turnstile: undefined }, slug: gate.slug, key: gate.key, origin, ...ours });
  if (ours) return json({ ok: true, url: `${origin}/approve?a=${admin}` });
  return json({ ok: true, url: `${origin}/?k=${gate.key}` });
}

/* ---------- spending and limits ---------- */
export class Ledger extends DurableObject {
  async once(k, ms) { const t = await this.ctx.storage.get('once:' + k); if (t && Date.now() - t < ms) return false; await this.ctx.storage.put('once:' + k, Date.now()); return true; }
  // Password tries: false when there were ten wrong ones in the last 15 minutes, also for the right one.
  async attempt(ok) { const l = (await this.ctx.storage.get('tries') || []).filter(t => Date.now() - t < 900_000); if (l.length >= 10) return false; if (!ok) await this.ctx.storage.put('tries', [...l, Date.now()]); return true; }
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY, ip TEXT, email TEXT, slug TEXT, key TEXT, at INTEGER); CREATE TABLE IF NOT EXISTS spend(month TEXT PRIMARY KEY, usd REAL, warned INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS sent(slug TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS building(slug TEXT PRIMARY KEY, at INTEGER); CREATE TABLE IF NOT EXISTS said(n INTEGER PRIMARY KEY, trade TEXT, words TEXT); CREATE TABLE IF NOT EXISTS looks(n INTEGER PRIMARY KEY, trade TEXT, look TEXT, top TEXT); CREATE TABLE IF NOT EXISTS quiet(who TEXT PRIMARY KEY, token TEXT, off INTEGER DEFAULT 0); CREATE TABLE IF NOT EXISTS homes(host TEXT PRIMARY KEY, slug TEXT)');
  }
  // Which finished site a customer's own address shows. One address belongs to one site, and a site has one address.
  site(host) { return this.sql.exec('SELECT slug FROM homes WHERE host = ?', host).toArray()[0]?.slug || ''; }
  claim(host, slug) { const had = this.site(host); if (had && had !== slug) return false; this.disconnect(slug); this.sql.exec('INSERT INTO homes VALUES(?, ?)', host, slug); return true; }
  disconnect(slug) { this.sql.exec('DELETE FROM homes WHERE slug = ?', slug); }
  // Who gets no reminders: people who unsubscribed and people who bought. Kept as a fingerprint of the address, never the address itself.
  quiet(who, off = 0) { this.sql.exec('INSERT OR IGNORE INTO quiet(who, token) VALUES(?, ?)', who, token()); if (off) this.sql.exec('UPDATE quiet SET off = 1 WHERE who = ?', who); return this.sql.exec('SELECT token, off FROM quiet WHERE who = ?', who).one(); }
  stop(t) { this.sql.exec('UPDATE quiet SET off = 1 WHERE token = ?', t); }
  admit({ id, ip, email, slug, key }) {
    this.sql.exec('DELETE FROM leads WHERE at < ?', Date.now() - 30 * DAY);
    const old = this.sql.exec('SELECT slug, key FROM leads WHERE id = ?', id).toArray()[0];
    if (old) return { ok: true, again: true, ...old }; // a double click or a retry gets the same preview
    const since = Date.now() - DAY, n = (col, v) => this.sql.exec(`SELECT count(*) c FROM leads WHERE ${col} = ? AND at > ?`, v, since).one().c;
    if ((ip && n('ip', ip) >= +this.env.PER_VISITOR_DAY) || n('email', email) >= +this.env.PER_VISITOR_DAY) return { ok: false, why: 'too_many' };
    if (this.sql.exec('SELECT count(*) c FROM leads WHERE at > ?', since).one().c >= +this.env.PER_DAY) return { ok: false, why: 'busy' };
    this.sql.exec('INSERT INTO leads VALUES(?,?,?,?,?,?)', id, ip, email, slug, key, Date.now());
    return { ok: true, slug, key };
  }
  month() { const m = new Date().toISOString().slice(0, 7); this.sql.exec('INSERT OR IGNORE INTO spend(month, usd) VALUES(?, 0)', m); return [m, this.sql.exec('SELECT usd, warned FROM spend WHERE month = ?', m).one()]; }
  // Set aside 25 cents for every build in progress, twice what the dearest one has cost so far, so several at once can't cross the cap.
  reserve(slug) {
    this.sql.exec('DELETE FROM building WHERE at < ? OR slug = ?', Date.now() - 20 * 60_000, slug);
    const busy = this.sql.exec('SELECT count(*) c FROM building').one().c;
    if (this.month()[1].usd + 0.25 * (busy + 1) > +this.env.MONTHLY_CAP_USD) return false;
    this.sql.exec('INSERT INTO building VALUES(?, ?)', slug, Date.now()); return true;
  }
  async answers(round) { const p = `trades${round}:`; return Object.fromEntries([...(await this.ctx.storage.list({ prefix: p }))].map(([k, v]) => [k.slice(p.length), v])); }
  answer(round, i, v) { return this.ctx.storage.put(`trades${round}:${i}`, v); }
  total() { return this.month()[1].usd; }
  release(slug) { this.sql.exec('DELETE FROM building WHERE slug = ?', slug); }
  async spent(usd) {
    const [m, row] = this.month(), total = row.usd + usd, cap = +this.env.MONTHLY_CAP_USD;
    this.sql.exec('UPDATE spend SET usd = ? WHERE month = ?', total, m);
    if (!row.warned && total >= cap * 0.8) {
      this.sql.exec('UPDATE spend SET warned = 1 WHERE month = ?', m);
      await mailOwner(this.env, `AI spending is at $${total.toFixed(2)} of your $${cap} monthly cap`, ['When it reaches the cap, new previews wait for you instead of building on their own.', 'Tell Claude if you want a higher cap.']).catch(() => {});
    }
  }
  // Google is free up to a monthly amount per kind of request. Each kind gets a daily limit that can't add up to that
  // amount even in a 31-day month, counted in Pacific time like Google does. Returns how many requests are allowed now.
  async google(kind, want = 1) {
    const day = `google-${kind}-` + new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' }), cap = +this.env[`GOOGLE_${kind.toUpperCase()}_DAY`] || 0;
    this.sql.exec('INSERT OR IGNORE INTO spend(month, usd) VALUES(?, 0)', day);
    const { usd: n, warned } = this.sql.exec('SELECT usd, warned FROM spend WHERE month = ?', day).one(), give = Math.max(0, Math.min(want, cap - n));
    if (give) this.sql.exec('UPDATE spend SET usd = usd + ? WHERE month = ?', give, day);
    if (give < want && !warned) {
      this.sql.exec('UPDATE spend SET warned = 1 WHERE month = ?', day);
      const what = { searches: 'Business search', views: 'Google info', photos: 'Google photos' }[kind];
      await mailOwner(this.env, `${what} reached today's free limit`, ['Nothing was charged. It starts again at midnight Pacific time.', { searches: 'Until then, people type their business name in the form.', views: 'Until then, previews show uploaded and stock photos.', photos: 'Until then, previews show the Google rating, reviews and hours with uploaded and stock photos.' }[kind]]).catch(() => {});
    }
    return give;
  }
  // No repeats: remembers which looks and opening photos each trade has had (nothing about the business), and picks a new one.
  look(trade, brief) {
    const used = this.sql.exec('SELECT look FROM looks WHERE trade = ? AND look IS NOT NULL ORDER BY n DESC LIMIT 300', trade).toArray().map(x => JSON.parse(x.look)), look = chooseLook(brief, used);
    this.sql.exec('INSERT INTO looks(trade, look) VALUES(?, ?)', trade, JSON.stringify({ ...look, order: look.order.join() }));
    return { look, usedLooks: used.slice(0, 40), usedTops: this.sql.exec('SELECT top FROM looks WHERE trade = ? AND top IS NOT NULL ORDER BY n DESC LIMIT 3', trade).toArray().map(x => x.top), usedHeads: this.sql.exec('SELECT words FROM said WHERE trade = ? ORDER BY n DESC LIMIT 4', trade).toArray().flatMap(x => JSON.parse(x.words)) };
  }
  opened(trade, top) { this.sql.exec('INSERT INTO looks(trade, top) VALUES(?, ?)', trade, top); }
  said(trade, words) { this.sql.exec('INSERT INTO said(trade, words) VALUES(?, ?)', trade, JSON.stringify(words)); }
  needsApproval() { return this.env.TEST !== '1' && this.sql.exec('SELECT count(*) c FROM sent').one().c < +this.env.APPROVE_FIRST; }
  markSent(slug) { this.sql.exec('INSERT OR IGNORE INTO sent VALUES(?)', slug); }
}

/* ---------- one preview ---------- */
const TRIES = 4, PHOTOS_PER_VIEW = 6;
const canBuy = r => r.status === 'ready' || !!r.price || !!r.run || !!r.paid; // a price we set for them opens the payment page even before there is a home page
const taken = r => !!(r.wanted || r.paid || r.checkout?.pending), orderOf = r => (r.paid && r.extras?.length ? { ...r.paid.cart, lines: [r.paid, ...r.extras].flatMap(x => x.cart.lines) } : r.paid?.cart) || (r.checkout?.pending && r.checkout.cart) || cartFor(r); // everything they bought
const owns = r => orderOf(r).lines.map(l => l.key), canAdd = r => !!r.paid && !r.paid.odd && addable(owns(r)).length > 0;
// Things they added later whose questions are still open. They are asked alone once the first form is done, and together with it before that.
const asking = r => r.setup?.sent ? (r.extras || []).filter(x => !x.sent) : [];
const onlyPlan = c => c.run ? { first: Date.now(), live: Date.now(), started: Date.now() } : undefined; // their site is up already and Stripe started the plan at the checkout
export class Preview extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.clients = new Set(); this.events = []; }
  async create({ brief, form, slug, key, origin, run, price }) {
    const had = await this.ctx.storage.get('rec'); if (had) return had.admin;
    // The heavier reading happens here, not in the front Worker, which gets very little computing time on Cloudflare's free plan.
    const env = this.env;
    brief.near = await env.ASSETS.fetch('https://a/cities.json').then(r => r.json()).then(c => nearby(c, brief.city)).catch(() => null);
    useLogo(brief, await Promise.race([readLogo(env, brief.logoKey), new Promise(f => setTimeout(f, 4000, null))]));
    Object.assign(brief, await ledger(env).look(guideKey(brief), brief)); brief.stock = shufflePhotos(brief.stock, brief.id);
    const first = await this.ctx.storage.get('rec'); if (first) return first.admin; // a double click got here first
    await this.save({ brief, form, slug, key, origin, admin: token(), ...(run ? { run } : {}), ...(price ? { price } : {}), ...(aiOn(env) ? { status: 'building' } : { status: 'hand', spec: safeSpec(brief) }), tries: 0, edit: {}, at: Date.now(), usd: 0, log: [] });
    await this.ctx.storage.setAlarm(Date.now()); return this.rec.admin;
  }
  save(rec) { this.rec = rec; return this.ctx.storage.put('rec', rec); }
  async load() { return this.rec ??= await this.ctx.storage.get('rec'); }
  say(e) { this.events.push(e); const s = `data: ${JSON.stringify(e)}\n\n`; for (const w of this.clients) w.write(new TextEncoder().encode(s)).catch(() => this.clients.delete(w)); }

  // The alarm runs the build on Cloudflare's side and is retried by the platform if the machine dies.
  async alarm() {
    const r = await this.load(); if (!r) return;
    if (r.checkout && !r.paid) await this.settle(r).catch(e => console.error('stripe', r.slug, e?.message));
    else if (r.paid) { await this.tellPaid(r); for (const x of r.extras || []) await this.tellPaid(r, x); }
    if (r.add?.id && !r.add.closed) await this.settleAdd(r).catch(e => console.error('stripe', r.slug, 'add', e?.message));
    if (!r.paid && !r.checkout?.pending && Date.now() - r.at >= +this.env.DELETE_DAYS * DAY) { if (r.setup?.files?.length) await this.env.MEDIA?.delete(r.setup.files.map(f => f.key)); if (r.hand) await this.clearHand(r, 'home', []); this.rec = null; await this.ctx.storage.deleteAll(); return; }
    if (r.status === 'building') {
      r.tries++; await this.save(r);
      try { await this.build(r); } catch (e) {
        console.error('build', r.slug, r.tries, e?.name, e?.message);
        if (e?.usd) { r.usd += e.usd; await ledger(this.env).spent(e.usd); }
        r.log.push(`Try ${r.tries}: ${String(e?.message || e).slice(0, 200)}`);
        if (r.tries < TRIES) { this.events = []; this.say({ t: 'status', text: 'That took a wrong turn, trying again' }); await this.save(r); await this.ctx.storage.setAlarm(Date.now() + [3, 30, 300][r.tries - 1] * 1000); return; }
        await this.hold(r, 'It did not finish after 4 tries. Open it to try again.');
      } finally { await ledger(this.env).release(r.slug); }
    }
    await this.mailMessages(r);
    if (r.full?.status === 'building') await this.fullSite(r);
    await this.remind(r);
    await this.deliver(r);
    await this.watchPlan(r);
    await this.watchAddress(r); await this.monthly(r);
    if (r.full?.status === 'building') await this.ctx.storage.setAlarm(this.next(r));
  }
  // Once a day we ask Stripe how a paid plan is doing. Only tells us: taking a site down is a person's decision.
  async watchPlan(r) {
    if (r.plan?.live && !r.plan.started && Date.now() >= (r.plan.next || 0)) await this.beginPlan(r);
    const id = r.paid?.subscription; if (!id || r.plan?.ended) return; const w = r.plan ??= { next: 0 }, gap = this.env.DEV === '1' && +this.env.PLAN_CHECK_MS || DAY;
    if (Date.now() >= w.next) {
      w.next = Date.now() + gap;
      try {
        const s = await readPlan(this.env, id), ends = s.cancel_at || (s.cancel_at_period_end && (s.current_period_end || s.items?.data?.[0]?.current_period_end)) || 0, day = new Date(ends * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' });
        const tell = (t, l) => mailOwner(this.env, `${t}: ${r.brief.business}`, [l, 'Nothing was changed on their site. What happens to it is up to you.', `${r.brief.name}, ${r.brief.email}${r.brief.phone ? `, ${r.brief.phone}` : ''}.`], [['Open the order', `${r.origin}/order?a=${r.admin}`]]);
        if (['canceled', 'unpaid', 'incomplete_expired'].includes(s.status)) { await tell('Plan ended', s.cancellation_details?.reason === 'payment_failed' || s.status === 'unpaid' ? 'Their monthly payment kept failing and Stripe stopped trying.' : 'They canceled, and the time they paid for is over.'); w.ended = Date.now(); }
        else {
          if (s.status !== 'past_due') w.late = w.lateTold = 0; else { w.late = (w.late || 0) + 1; if (w.late > 1 && !w.lateTold) { await tell('Payment keeps failing', 'Their monthly payment did not go through, and it is still unpaid a day later. Stripe keeps trying for now.'); w.lateTold = Date.now(); } }
          if (!ends) w.endsTold = 0; else if (w.endsTold !== ends) { await tell(`Plan ends ${day}`, `They canceled. It is paid until ${day}.`); w.endsTold = ends; }
        }
      } catch (e) { console.error('plan', r.slug, e?.message); }
      await this.save(r);
    }
    const at = this.next(r), set = await this.ctx.storage.getAlarm(); if (!set || set > at) await this.ctx.storage.setAlarm(at);
  }
  async hold(r, why) { r.status = 'held'; r.why = why; await this.save(r); this.say({ t: 'held' }); }

  async build(r) {
    const env = this.env, ai = getAi(env), b = r.brief, t0 = Date.now(), book = ledger(env);
    const pay = async usd => { r.usd += usd; if (usd) await book.spent(usd); };
    if (!await book.reserve(r.slug)) return this.hold(r, 'The monthly AI spending cap is reached.');
    let site = null, draft = r.draft;
    if (!draft) {
      if (b.link || b.inspo.length) this.say({ t: 'status', text: b.link ? 'Reading what you sent us' : 'Looking at the sites you like' });
      const [own, liked, images] = await Promise.all([readSite(b.link, { wantText: true }), Promise.all(b.inspo.slice(0, 3).map(async x => { const s = await readSite(x.site, {}); return { ...x, ...(s ? { colors: s.colors, fonts: s.fonts } : {}) }; })), this.aiImages(b)]);
      site = own; r.site = own;
      this.say({ t: 'status', text: 'Picking a design and colors' });
      const onText = liveParts(b, knownText(b, site), { base: this.base(r), google: this.google() }, x => this.say(x));
      const w = await ai.write({ brief: b, site, inspo: liked, images }, onText);
      await pay(w.usd); draft = normalize(w.data, b); r.draft = draft; r.wrote = Date.now() - t0; await this.save(r);
    } else site = r.site;

    this.say({ t: 'status', text: 'Checking every line for things you never told us' });
    const known = knownText(b, site), lines = Object.fromEntries(written(draft));
    const seen = await ai.readFacts({ brief: b, site, lines }); await pay(seen.usd);
    if (!seen.build) return this.hold(r, `The checker flagged this business: ${tidy(seen.reason, 300)}`);
    const merge = () => { const m = new Map(audit(draft, known).map(x => [x.path, x.why])); for (const x of seen.unsupported) if (lines[x.path]) m.set(x.path, [...(m.get(x.path) || []), tidy(x.why, 160)]); return m; };
    const bad = merge(); r.fixed = bad.size;
    if (bad.size) {
      this.say({ t: 'status', text: 'Checking every line' });
      const fix = await ai.rewrite({ brief: b, bad: [...bad].map(([path, why]) => ({ path, text: lines[path], problems: why })) }); await pay(fix.usd);
      const done = new Set();
      for (const l of fix.lines) if (bad.has(l.path) && l.text.trim()) { setPath(draft, l.path, l.text); done.add(l.path); }
      const again = normalize(draft, b); Object.assign(draft, again);
      const still = new Set(audit(draft, known).map(x => x.path)); for (const p of bad.keys()) if (!done.has(p)) still.add(p);
      for (const p of still) useSafe(draft, b, p);
      sweep(draft, b);
    }
    r.spec = draft; if (!b.media.length && draft.look.top) await book.opened(guideKey(b), draft.look.top); await book.said(guideKey(b), headings(draft, b)); delete r.draft; r.ms = Date.now() - t0;
    if (await book.needsApproval()) { r.status = 'approve'; await this.save(r); this.say({ t: 'held' }); }
    else { r.status = 'ready'; await this.save(r); this.say({ t: 'done' }); }
  }
  base(r) { return new URL(r.origin).pathname.replace(/\/$/, ''); }

  // Small copies of the logo and photos so the AI can match colors and describe pictures correctly.
  async aiImages(b, from = 0) {
    if (!this.env.MEDIA || !this.env.IMAGES) return [];
    const want = [...(b.logoKey ? [{ key: b.logoKey, label: 'Their logo:' }] : []), ...b.media.map((m, n) => ({ ...m, n })).filter(m => m.n >= from && m.type.startsWith('image/')).slice(0, from ? 12 : 8).map(m => ({ key: m.key, label: `Owner photo ${m.n}:` }))];
    const out = await Promise.all(want.map(async w => { try {
      const o = await this.env.MEDIA.get(w.key); if (!o) return null;
      const buf = new Uint8Array(await (await this.env.IMAGES.input(o.body).transform({ width: 768, height: 768, fit: 'scale-down' }).output({ format: 'image/jpeg', quality: 75 })).response().arrayBuffer());
      let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode(...buf.subarray(i, i + 8192));
      return { label: w.label, type: 'image/jpeg', data: btoa(s) };
    } catch { return null; } }));
    return out.filter(Boolean);
  }

  // A picture of the top of their home page, for the emails, taken once with Cloudflare's own browser (10 minutes a day are free). No picture is
  // never a reason to hold an email back.
  async shot(r, admin) {
    if (!this.env.BROWSER || this.env.PICTURES !== '1') return null; if (!r.pic) { r.pic = token(20); await this.save(r); } const had = await this.ctx.storage.get('shot'); if (had) return had;
    for (let i = 0; i < 3; i++) try {
      const x = await this.env.BROWSER.quickAction('screenshot', { url: `${r.origin}/${admin ? `?a=${admin}` : ''}`, viewport: { width: 1200, height: 740 }, addStyleTag: [{ content: '#ccg-bar,.preview,.ongoogle,#ccg-owner{display:none!important}' }], gotoOptions: { waitUntil: 'networkidle2', timeout: 20_000 }, screenshotOptions: { type: 'jpeg', quality: 80 } });
      if (x.ok) { const pic = await x.arrayBuffer(); if (pic.byteLength > 5000 && pic.byteLength < 1_500_000) { await this.ctx.storage.put('shot', pic); return pic; } return null; }
      const why = (await x.text()).slice(0, 200); console.error('picture', r.slug, x.status, why); if (x.status !== 429 || /today/.test(why)) return null; await new Promise(f => setTimeout(f, 11_000)); // one picture every ten seconds
    } catch (e) { console.error('picture', r.slug, e?.message); return null; }
    return null;
  }
  // The whole set of emails for one sample preview, to our own inbox.
  async samples() {
    const r = await this.load(); if (!r?.spec || this.env.TEST !== '1') return ''; const pic = await this.shot(r), url = `${r.origin}/?k=${r.key}`;
    const all = sampleCart(), sold = { ...r, paid: { at: Date.now(), cart: all }, plan: { first: Date.now() }, setup: null }; let n = 0;
    const env = { ...this.env, ASSETS: this.env.ASSETS, EMAIL: { send: m => this.env.EMAIL.send({ ...m, subject: `[Sample ${++n} of 6, ${n < 5 ? 'customer' : 'you'}] ${m.subject}` }) } };
    await mailReady(env, r, this.until(r), pic); await mailLastDay(env, r, r.at + +this.env.KEEP_DAYS * DAY, pic, `${new URL(r.origin).origin}/stop/${(await ledger(this.env).quiet('sample')).token}`);
    await mailPaid(env, sold, all); await mailLive(env, sold, url, pic, 'ricosburgers.com'); await mailNew(env, r, { until: this.until(r), go: ['See their preview', url] }, pic); await mailSale(env, sold, all, {});
    return pic ? 'With the picture of the site.' : 'The picture of the site did not work this time.';
  }

  // One reminder, 24 hours before the preview comes down. Never to someone who bought or unsubscribed, and never without our mailing address on it.
  remindAt(r) { return r.at + (+this.env.KEEP_DAYS - 1) * DAY; }
  async who(r) { return this.env.TEST === '1' ? r.slug : [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(r.brief.email.toLowerCase())))].map(x => x.toString(16).padStart(2, '0')).join(''); }
  async remind(r) {
    const ends = r.at + +this.env.KEEP_DAYS * DAY; if (r.reminded || r.status !== 'ready' || !r.mail?.customer || taken(r) || Date.now() < this.remindAt(r) || Date.now() > ends) return;
    if (this.env.TEST !== '1' && this.env.DEV !== '1' && !this.env.MAIL_ADDRESS) { r.reminded = 'no mailing address'; return this.save(r); }
    try { const q = await ledger(this.env).quiet(await this.who(r)); if (!q.off) await mailLastDay(this.env, r, ends, await this.shot(r), `${new URL(r.origin).origin}/stop/${q.token}`); r.reminded = Date.now(); }
    catch (e) { console.error('email', r.slug, 'last day', e?.message); r.remindTries = (r.remindTries || 0) + 1; if (r.remindTries >= 5) r.reminded = 'failed'; }
    await this.save(r);
  }

  // Emails are sent once each; the flags survive restarts.
  async deliver(r) {
    const mail = r.mail ??= {}, base = r.origin, b = r.brief, info = [[b.trade, b.city].filter(Boolean).join(', '), [b.name, b.email, b.phone].filter(Boolean).join(', ')];
    const once = async (k, f) => { if (mail[k]) return; await f(); mail[k] = Date.now(); await this.save(r); };
    const approve = ['Look at it and approve', `${base}/approve?a=${r.admin}`];
    try {
      if (r.status === 'hand') await once('request', () => mailNew(this.env, r, { title: r.run ? 'New customer, only the monthly plan' : 'New request', why: r.run ? 'Their own website stays as it is. The payment link for them is on the page below.' : `They want to see their home page. We promised it by ${homeDue(r)}.`, go: ['Open the request', approve[1]] }));
      if (r.status === 'approve') await once('ask', async () => mailNew(this.env, r, { ...(r.hand ? { title: 'Ready for you to check', why: 'Their home page is built. They hear nothing until you press send.', go: ['Look at it and send it', approve[1]] } : { title: 'Approve this preview', why: 'They have not been sent anything yet.', go: approve }) }, await this.shot(r, r.admin)));
      if (r.status === 'held') await once('held', () => mailNew(this.env, r, { title: 'Needs you', why: `${r.why || ''} They were told they will hear back within 2 business days.`.trim(), go: ['Open it', approve[1]] }));
      if (r.status === 'ready') {
        const pic = mail.customer && (mail.copy || mail.ask) ? null : await this.shot(r); await once('customer', () => mailReady(this.env, r, this.until(r), pic));
        if (!mail.ask) await once('copy', () => mailNew(this.env, r, { until: this.until(r), go: ['See their preview', `${base}/?k=${r.key}`] }, pic));
        await ledger(this.env).markSent(r.slug);
      }
      await this.ctx.storage.setAlarm(this.next(r));
    } catch (e) {
      console.error('email', r.slug, e?.code, e?.message);
      r.mailTries = (r.mailTries || 0) + 1; await this.save(r);
      if (r.mailTries === 5) await mailOwner(this.env, `Email problem: ${r.brief.business}`, [mail.customer || r.status !== 'ready' ? 'An email to you about this request did not go through. The details are below.' : `We could not email ${r.brief.email}. Their preview is ready, so reach them another way.`, ...info], [['Their preview', `${base}/?k=${r.key}`]]).catch(() => {});
      await this.ctx.storage.setAlarm(r.mailTries >= 5 ? this.next(r) : Date.now() + 60_000 * 3 ** r.mailTries);
    }
  }

  async fetch(request) {
    try { return await this.answer(request); } catch (e) { // says what went wrong instead of Cloudflare's blank error page; the reason only with our own secret link
      const r = await this.load().catch(() => null), mine = same(new URL(request.url).searchParams.get('a'), r?.admin); console.error('page', r?.slug, request.method, request.headers.get('x-path'), e?.stack || e);
      return html(notePage('That did not go through', mine ? `Go back and try again. What the computer said: ${esc(String(e?.message || e).slice(0, 300))}` : 'Go back and try again in a minute.'), 500);
    }
  }
  async answer(request) {
    const u = new URL(request.url), base = request.headers.get('x-base') || '', path = request.headers.get('x-path') || '/', r = await this.load();
    const host = request.headers.get('x-own'); if (host) return this.ownAddress(request, r, u, path, host);
    if (!r) return html(notePage('This preview has expired', 'You can make a new one any time at clickcreategrow.com.'), 404);
    const cookies = request.headers.get('cookie') || '', k = u.searchParams.get('k');
    if (k && request.method === 'GET') return new Response(null, { status: 302, headers: { location: base + path, 'cache-control': 'no-store', ...(same(k, r.key) ? { 'set-cookie': `k=${r.key}; Path=${base || '/'}; Max-Age=${30 * 86400}; HttpOnly; SameSite=Lax${this.env.DEV === '1' ? '' : '; Secure'}` } : {}) } });
    const owner = same(/(?:^|; )k=([a-z0-9]+)/.exec(cookies)?.[1], r.key), admin = same(u.searchParams.get('a'), r.admin);
    const from = request.headers.get('origin'); // our private pages hide their address, so their own buttons arrive as "null": those need the secret in the link
    if (path === '/site/message') return this.message(request, r, base); // a public form, so any visitor may send it
    if (request.method !== 'GET' && from && (from === 'null' ? !admin : URL.parse(from)?.host !== u.host)) return json({ ok: false }, 403);

    if (path.startsWith('/picture/')) { const pic = r.pic && same(path.slice(9), `${r.pic}.jpg`) && await this.ctx.storage.get('shot'); return pic ? new Response(pic, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', 'x-robots-tag': 'noindex' } }) : json({ ok: false }, 404); } // for our emails
    if (!admin && !r.paid && !r.checkout?.pending && Date.now() - r.at > +this.env.KEEP_DAYS * DAY) {
      if (path === '/want' && owner && request.method === 'POST') { r.came ??= r.at; r.at = Date.now(); await this.save(r); await this.ctx.storage.setAlarm(this.next(r)); return Response.redirect(`${r.origin}/buy`, 303); } // their 14 days start again
      return html(expiredPage(r, owner, base), 410);
    }
    if (path === '/events' && owner) return this.stream(r);
    if (path === '/google') {
      if (!r.brief.placeId || !this.env.GOOGLE_PLACES_KEY || (r.status !== 'ready' && !owner && !admin) || !await ledger(this.env).google('views')) return json({ ok: false }, 404);
      const n = Math.max(0, Math.min(PHOTOS_PER_VIEW, +u.searchParams.get('n') || 0));
      try { return json(await liveInfo(this.env, r.brief.placeId, n, want => ledger(this.env).google('photos', want))); } catch (e) { console.error('google', e?.message); return json({ ok: false }, 502); }
    }
    if (path === '/hand/file' || path === '/hand/done') return admin ? this.putHand(request, r, u, path) : json({ ok: false }, 403);
    if (path.startsWith('/media/up-') && !owner && !admin) return json({ ok: false }, 404);
    if (path.startsWith('/media/')) return this.media(r, decodeURIComponent(path.slice(7)), +u.searchParams.get('w') || 0, request);
    if (path === '/order') { // our own page for this order, from the sale email
      if (!admin || !taken(r)) return html(notePage('That link is not right', 'Open the newest email and try again.'), 403);
      let say = ''; if (request.method === 'POST') { const what = u.searchParams.get('do'); if (what === 'build' && aiOn(this.env)) { await this.startFull(r, true); } else if (what === 'fix' && aiOn(this.env)) { await this.startFix(r, String((await request.formData()).get('what') || '')); } else if (what === 'send' && r.full?.status === 'ready') await this.sendLive(r); else if (what) say = await this.orderStep(r, what, request); return Response.redirect(`${r.origin}/order?a=${r.admin}${say.startsWith('#') ? say : say ? `&say=${say}#${/^box/.test(say) ? 'email' : 'address'}` : ''}`, 303); }
      return html(orderPage({ base, r, cart: orderOf(r), setup: this.latest(r), more: canAdd(r), mail: this.mailbox(r), say: u.searchParams.get('say'), box: this.inbox(r), stats: r.full ? this.statsSince(dayOf(Date.now()).slice(0, 8) + '01') : null, stripe: r.paid?.customer && `https://dashboard.stripe.com/${this.env.TEST === '1' ? 'test/' : ''}customers/${r.paid.customer}` }));
    }
    const ours = admin || same(/(?:^|; )o=([^;]+)/.exec(cookies)?.[1] || '', r.admin), keep = x => { if (admin) for (const [n, v, at] of [['k', r.key, base || '/'], ['o', r.admin, `${base}${r.hand ? '' : '/site'}` || '/']]) x.headers.append('set-cookie', `${n}=${v}; Path=${at}; Max-Age=86400; HttpOnly; SameSite=Lax${this.env.DEV === '1' ? '' : '; Secure'}`); return x; }; // o: we see the newest version, also on its other pages
    if (path.startsWith('/draft/')) { // the site while it is being built, opened only by our own browser check
      const [, , id, ...rest] = path.split('/'), d = await this.ctx.storage.get('draft'); if (!d || !same(d.id, id)) return html(notePage('That page is not here', 'Go back to the home page.', `${base}/`), 404);
      const c = siteContext(d.x, d.order, d.site, { base: `${base}/draft/${id}`, assets: base }), at = rest.filter(Boolean).join('/'), page = c.brief.pages.find(p => (p === 'Home' ? '' : pageSlug(p)) === at); return page ? siteHtml(drawPage(d.x, c, page).replace('<head>', () => `<head>${CATCH}`), 200) : html('', 404);
    }
    if (path === '/site' || path.startsWith('/site/')) { // the finished site, on our own address until it has its own
      const f = ours ? r.full : await this.shown(r); // the customer only ever sees a version a person said yes to
      if (!owner && !ours && !f) return html(notePage('That link is not right', 'Open the newest email and try again.'), 403);
      if (!f || ours && f.status !== 'ready' && !f.fix) return html(notePage('Not finished yet', 'Your site is still being made. We email you the link when it is ready.'));
      if (path === '/site') return Response.redirect(`${r.origin}/site/${admin ? `?a=${r.admin}` : ''}`, 302);
      if (f.hand) return await this.handFile(r, 'site', f.hand, path.slice(6), request, { at: `${base}/site/`, send: `${base}/site/message${ours && !(f.ok >= f.at) ? '?t=1' : ''}` }).then(x => x && keep(x)) || html(notePage('That page is not here', 'Go back to the home page.', `${base}/site/`), 404);
      const es = !!f.es && /^\/site\/es(\/|$)/.test(path), want = es ? `/site/${path.slice(9)}` : path, c = siteContext(f, f.order, f.site, { base: `${base}/site`, assets: base, send: `${base}/site/message${ours && !(f.ok >= f.at) ? '?t=1' : ''}`, lang: es ? 'es' : 'en' }), page = c.brief.pages.find(p => want === `/site/${p === 'Home' ? '' : pageSlug(p) + '/'}` || (p !== 'Home' && want === `/site/${pageSlug(p)}`));
      const x = page && siteHtml(es ? toSpanish(drawPage(f, c, page), f.es, c.base) : drawPage(f, c, page), 200); if (x) keep(x);
      return x || html(notePage('That page is not here', 'Go back to the home page.', `${base}/site/`), 404);
    }
    if (path === '/approve') {
      if (!admin) return html(notePage('That link is not right', 'Open the newest email and try again.'), 403);
      const what = request.method === 'POST' ? u.searchParams.get('do') : '', say = what === 'price' ? await this.setPrice(r, (await request.formData().catch(() => new FormData())).get('usd')) : what === 'run' || what === 'site' ? await this.setRun(r, what === 'run') : ''; if (say) return Response.redirect(`${r.origin}/approve?a=${r.admin}&say=${say}#price`, 303);
      if (r.hand || r.status === 'hand') { if (request.method === 'POST' && r.hand?.home?.draft) await this.sendHome(r); return request.method === 'POST' ? Response.redirect(`${r.origin}/approve?a=${r.admin}`, 303) : html(requestPage(r, base, u.searchParams.get('say'))); }
      if (request.method === 'POST' && r.spec && ['approve', 'held'].includes(r.status)) { r.status = 'ready'; await this.save(r); await this.ctx.storage.setAlarm(Date.now()); }
      if (request.method === 'POST' && !r.spec && r.status === 'held') { r.status = 'building'; r.tries = 0; r.mail = {}; await this.save(r); await this.ctx.storage.setAlarm(Date.now()); }
      return html(approvePage(r, `${base}/?a=${r.admin}`));
    }
    if (request.method === 'POST' || request.method === 'PUT') return owner && canBuy(r) ? this.change(request, r, path) : json({ ok: false }, 403);

    if (r.status === 'building') return owner ? html(livePage(context({ brief: r.brief, spec: safeSpec(r.brief), base, live: true, google: this.google() }))) : html(notePage('Almost ready', 'This preview is still being made.'));
    const shop = owner && canBuy(r) && ['/buy', '/paid', '/setup', '/changes', '/add', '/add/paid'].includes(path);
    if (r.status !== 'ready' && owner && (r.paid || r.run) && !admin && !shop) return Response.redirect(`${r.origin}/${r.paid ? 'setup' : 'buy'}`, 302); // they paid before there was a home page to show
    if (r.status !== 'ready' && !admin && !shop) return html(notePage('We have everything we need', `Your preview for ${r.brief.business} is getting a final look. We will email the link to you within 2 business days.`));
    if (!r.spec && !shop) return html(notePage('Nothing to show yet', r.why || ''));
    if (path === '/changes' && owner && r.paid) {
      const f = await this.shown(r), soon = !f && r.paid.cart.run; if (!f && !soon) return Response.redirect(`${r.origin}/buy`, 302);
      return html(askPage({ base, shell, r, link: this.siteLink(r), mailTo: this.mailTo(r), box: this.inbox(r), files: this.loose(r), ended: !!r.plan?.ended, more: canAdd(r), soon }));
    }
    if (shop && path.startsWith('/add') && r.paid && !r.paid.odd) { // something more, for someone who already bought
      if (r.add?.id && !r.add.closed) await this.settleAdd(r).catch(e => console.error('stripe', r.slug, 'add', e?.message));
      if (r.add?.pending) return html(notePage('Your bank payment is on its way', 'Banks take a few days. We start as soon as it arrives, and you can add something else after that.'));
      if (path === '/add/paid') return Response.redirect(`${r.origin}/${asking(r).length || !r.setup?.sent ? 'setup' : 'add'}`, 302);
      return html(addPage({ base, brief: r.brief, has: owns(r), cart: addCart(r.addPicks, owns(r)), pay: stripeOn(this.env), pk: publicKey(this.env), script: scriptUrl(this.env), test: this.canPretend(), back: this.siteLink(r) }), 200, policy(this.env));
    }
    if (shop && path !== '/changes') {
      if (r.checkout && !r.paid && stripeOn(this.env)) await this.settle(r).catch(e => console.error('stripe', r.slug, e?.message));
      const late = asking(r); if (late.length) { const lines = late.flatMap(x => x.cart.lines); return html(donePage({ base, brief: r.brief, cart: { lines }, paid: { today: late.reduce((n, x) => n + x.today, 0) }, back: this.siteLink(r), setup: { ...this.answers(r), sent: 0 } })); }
      if (taken(r)) return html(donePage({ base, brief: r.brief, more: canAdd(r), cart: orderOf(r), paid: r.paid, waiting: !r.paid && r.checkout?.pending && r.checkout.cart, setup: this.answers(r), full: await this.shown(r), due: doneBy(r), hold: !!onHold(r), plan: r.plan, back: r.paid?.cart.run ? this.siteLink(r) : undefined, manage: r.paid?.subscription && this.env.MANAGE_URL }));
      return path !== '/buy' ? Response.redirect(`${r.origin}/buy`, 302) : html(buyPage({ base, brief: r.brief, cart: cartFor(r), pay: stripeOn(this.env), pk: publicKey(this.env), script: scriptUrl(this.env), test: this.canPretend() }), 200, policy(this.env));
    }
    if (r.hand?.home || r.status === 'hand') {
      const h = r.hand?.home || {}, f = ours ? h.draft || h.live : h.live; if (!f) return html(notePage('Not built yet', 'There is no home page here yet.'), 404); const mine = owner && r.status === 'ready' && !(ours && admin), bought = taken(r);
      const x = await this.handFile(r, 'home', f, path, request, { at: `${base}/`, preview: true, bar: handBar({ base, brief: r.brief, owner: mine, bought: mine && bought, price: buildPrice(r) }), extra: mine ? ownerBox({ base, until: this.until(r), wanted: bought, brief: r.brief, spec: r.spec, tabs: r.edit?.tabs, setup: r.setup, asks: r.asks, checkout: stripeOn(this.env), price: buildPrice(r), hand: true }) : '' });
      return x ? keep(x) : html(notePage('That page is not here', 'Go back to the home page of this preview.', base + '/'), 404);
    }
    const page = findPage(r.brief, path); if (!page) return html(notePage('That page is not here', 'Go back to the home page of this preview.', base + '/'), 404);
    const c = context({ brief: r.brief, spec: r.spec, edit: r.edit, base, owner: owner && r.status === 'ready', bought: owner && taken(r), google: this.google() }); c.price = r.price;
    return html(renderPage(c, page, { extra: c.owner ? ownerBox({ base, until: this.until(r), wanted: taken(r), brief: r.brief, spec: c.s, tabs: r.edit?.tabs, setup: r.setup, asks: r.asks, checkout: stripeOn(this.env), price: buildPrice(r) }) : '' }), 200, this.env.TEST === '1' && c.owner ? { 'x-build': `${((r.ms || 0) / 1000).toFixed(1)}s $${r.usd.toFixed(4)} fixed ${r.fixed || 0} tries ${r.tries}` } : {});
  }
  answers(r) { return { v: {}, files: [], ...r.setup, hand: !aiOn(this.env), fresh: r.status !== 'ready', wantPages: (r.form?.pages || []).filter(p => typeof p === 'string' && p !== 'Home').join(', ').slice(0, 400), needs: r.needs || [], list: !aiOn(this.env) ? '' : (r.spec?.services?.items || []).map(x => x.name).join('\n'), pages: r.spec ? sitePages(r.brief, r.spec, r.edit?.tabs).map(p => p.name) : [], asked: (r.asks || []).map(a => a.text).join('\n').slice(0, 6000) }; } // what they typed on the preview counts as answered
  // For our own page: what the finished site really uses, when a change they typed is newer than the form.
  latest(r) { const a = this.answers(r), o = r.full?.status === 'ready' && r.full.order; return !o ? a : { ...a, v: { ...a.v, ...(o.phone ? { phone: o.phone } : {}), ...(o.hours.length ? { hours: o.hours.join('\n') } : {}), ...(o.address ? { address: o.address } : {}) } }; }
  google() { return !!this.env.GOOGLE_PLACES_KEY; }
  until(r) { return new Date(r.at + +this.env.KEEP_DAYS * DAY).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' }); }
  stream(r) {
    const { readable, writable } = new TransformStream(), w = writable.getWriter(), e = new TextEncoder();
    const past = r.status === 'ready' ? [{ t: 'done' }] : r.status === 'building' ? this.events : [{ t: 'held' }];
    this.clients.add(w); w.closed.catch(() => {}).finally(() => this.clients.delete(w));
    w.write(e.encode('retry: 1500\n\n' + past.map(x => `data: ${JSON.stringify(x)}\n\n`).join(''))).catch(() => this.clients.delete(w));
    return new Response(readable, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
  }
  // TEST ONLY: counts an order as paid without any money, so the steps after a purchase can be tried. Off the test version this does not exist.
  canPretend() { return (this.env.TEST === '1' || this.env.DEV === '1') && !/_live_/.test(this.env.STRIPE_KEY || ''); }
  async change(request, r, path) {
    if (path === '/test-paid') {
      if (!this.canPretend()) return json({ ok: false }, 404);
      if (!taken(r)) { const c = cartFor(r); r.paid = { test: true, at: Date.now(), today: c.today, monthly: c.monthly, cart: c }; r.plan ??= onlyPlan(c); await this.save(r); await this.tellPaid(r); }
      return Response.redirect(`${r.origin}/paid`, 303);
    }
    if (path.startsWith('/add/')) return this.turn = (this.turn || Promise.resolve()).catch(() => {}).then(() => this.addMore(request, r, path));
    if (path === '/changes') return this.askChange(request, r);
    if (path.startsWith('/setup')) return taken(r) ? this.setup(request, r, path) : json({ ok: false }, 409);
    if (path === '/change') {
      if (taken(r)) return json({ ok: false, error: 'done' }, 409); // from here on it goes in their answers
      const raw = await request.text(); if (raw.length > 8000) return json({ ok: false }, 413); let d; try { d = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
      const all = r.asks ||= [], text = String(d?.text || '').trim().slice(0, 1500); if (d?.undo) r.asks = all.filter(a => a.at !== d.undo);
      else { if (!text) return json({ ok: false }, 400); if (all.length >= 10 || all.reduce((n, a) => n + a.text.length + 1, text.length) > 6000) return json({ ok: false, error: 'many' }, 429); all.push({ at: Math.max(Date.now(), (all.at(-1)?.at || 0) + 1), text }); }
      await this.save(r); return json({ ok: true, html: askList(r.asks) }); // no email: it shows up with their answers if they buy
    }
    if (path === '/cart') {
      let d; try { d = JSON.parse((await request.text()).slice(0, 200)); } catch { return json({ ok: false }, 400); } const x = item(d.key);
      if (taken(r)) return json({ ok: false, error: 'done' }, 409); if (!sellable(x)) return json({ ok: false, error: 'bad' }, 400);
      r.edit = { ...r.edit, picks: pickOne(cartFor(r).lines.map(l => l.key).filter(k => item(k).pick), x, d.on) }; await this.save(r); return json({ ok: true, cart: this.cart(r) });
    }
    if (path === '/want') return this.turn = (this.turn || Promise.resolve()).catch(() => {}).then(() => this.want(request, r)); // one at a time, so two clicks never leave two open bills
    return json({ ok: false }, 404);
  }
  cart(r) { return cartJson(cartFor(r), stripeOn(this.env)); }
  next(r) { if (r.full?.status === 'building') return Math.min(...this.waiting(), Math.max(Date.now() + 1000, r.full.wait || 0)); if (r.checkout?.pending && !r.paid) return Date.now() + DAY / 2; const checks = r.checkout && !r.paid ? [20, 130].map(m => r.checkout.at + m * 60_000).filter(t => t > Date.now()) : []; const nudge = r.status === 'ready' && r.mail?.customer && !r.reminded && !taken(r) && Date.now() < r.at + +this.env.KEEP_DAYS * DAY ? [Math.max(this.remindAt(r), Date.now() + (r.remindTries ? 3600_000 : 1000))] : []; const adds = [...(r.extras || []).map(x => x.mail?.next), ...(!r.add?.id || r.add.closed ? [] : r.add.pending ? [Date.now() + DAY / 2] : [20, 130].map(m => r.add.at + m * 60_000).filter(t => t > Date.now()))].filter(Boolean).map(t => Math.max(t, Date.now() + 1000)); const due = [...adds, r.domain && !r.domain.told && r.domain.next, r.report?.next].filter(Boolean).map(t => Math.max(t, Date.now() + 1000)); const plan = r.plan?.live && !r.plan.started && !r.plan.stuck ? [Math.max(r.plan.next || 0, Date.now() + 1000)] : r.paid?.subscription && !r.plan?.ended ? [Math.max(r.plan?.next || Date.now() + (this.env.DEV === '1' && +this.env.PLAN_CHECK_MS || DAY), Date.now() + 1000)] : []; return Math.min(...this.waiting(), ...checks, ...nudge, ...plan, ...due, r.paid ? (r.paidMail ? r.paidMail.next || Date.now() + 365 * DAY : Date.now() + 60_000) : r.at + +this.env.DELETE_DAYS * DAY + 1000); }
  bought(r, c) { return [`${r.brief.name}, ${r.brief.email}${r.brief.phone ? `, ${r.brief.phone}` : ''}.`, ...c.lines.map(l => `${l.qty > 1 ? `${l.qty} x ` : ''}${l.name}: ${dollars(l.total)} ${l.every ? 'a month' : 'one time'}`), `Today: ${dollars(c.today)}.${c.monthly ? ` Then ${dollars(c.monthly)} a month${c.run ? '' : ' from the day their site is live'}.` : ''}`]; }
  async want(request, r) {
    let seen; try { seen = JSON.parse((await request.text()).slice(0, 300)); } catch { return json({ ok: false }, 400); }
    if (r.checkout && !r.paid && stripeOn(this.env)) await this.settle(r).catch(() => {});
    if (taken(r)) return json({ ok: true });
    const c = cartFor(r); if (seen.today !== c.today || seen.monthly !== c.monthly) return json({ ok: false, error: 'changed', cart: this.cart(r) }, 409); // they always pay what was on their screen
    if (stripeOn(this.env)) {
      if (seen.agree !== true) return json({ ok: false, error: 'agree' }, 400);
      const n = (r.checkout?.n || 0) + 1; if (n > 60) return json({ ok: false, error: 'many' }, 429);
      if (r.checkout?.id && !r.checkout.closed) try { await closeCheckout(this.env, r.checkout.id); } catch { // an older total can't be paid once they come back for a new one
        await this.settle(r).catch(() => {}); if (taken(r)) return json({ ok: true }); if (!r.checkout.closed) return json({ ok: false, error: 'stripe' }, 502); }
      r.checkout = { n, at: Date.now(), closed: true }; await this.save(r);
      try { const s = await openCheckout(this.env, { slug: r.slug, email: r.brief.email, origin: r.origin, cart: c, n, terms: termsText(c) }); r.checkout = { n, at: Date.now(), id: s.id, cart: c, lines: s.lines, agreed: { at: Date.now(), text: agreeText(c) } }; await this.save(r); await this.ctx.storage.setAlarm(this.next(r)); return json({ ok: true, ...(s.form ? { form: s.form } : { checkout: s.url }) }); }
      catch (e) { console.error('stripe', r.slug, e?.message); return json({ ok: false, error: 'stripe' }, 502); }
    }
    r.wanted = Date.now(); await this.save(r);
    await mailOwner(this.env, `They want it: ${r.brief.business}`, this.bought(r, c), [['Their preview', `${r.origin}/?k=${r.key}`]]);
    return json({ ok: true });
  }
  // Asks Stripe itself whether this checkout was paid. The page they come back to proves nothing on its own.
  async settle(r) {
    const k = r.checkout; if (!k?.id || r.paid) return !!r.paid;
    const x = await this.readBill(r, k); if (!x || r.paid) return !!r.paid; const { s, odd } = x;
    r.edit = { ...r.edit, picks: k.cart.lines.map(l => l.key).filter(x => item(x)?.pick) }; // the order is what was on that bill, whatever anyone clicked after it was opened
    r.paid = { ...(odd ? { odd } : {}), at: Date.now(), session: s.id, customer: s.customer, intent: s.payment_intent, agreed: k.agreed, today: s.amount_total / 100, monthly: k.cart.monthly, cart: k.cart, ...(k.cart.run && s.subscription ? { subscription: s.subscription } : {}) }; r.plan ??= onlyPlan(k.cart); await this.save(r);
    await this.who(r).then(w => ledger(this.env).quiet(w, 1)).catch(e => console.error('quiet', r.slug, e?.message));
    await this.tellPaid(r); await this.startFull(r);
    return true;
  }
  // One bill, as Stripe has it now: null until it is paid. k is the checkout we saved, for the first order or for something added later.
  async readBill(r, k) {
    const s = await readCheckout(this.env, k.id); if (s.status === 'expired') { k.closed = true; await this.save(r); return null; }
    if (s.client_reference_id !== r.slug) return null;
    if (s.status !== 'complete' && s.payment_status !== 'paid') return null;
    if (s.payment_status !== 'paid') { // a bank payment takes days: we wait for it, and nobody can pay a second time meanwhile
      const tell = (t, l) => mailOwner(this.env, `${t}: ${r.brief.business}`, [l, ...this.bought(r, k.cart)], [['Their preview', `${r.origin}/?k=${r.key}`]]).catch(e => console.error('email', r.slug, e?.message));
      if (!k.pending) { k.pending = Date.now(); await this.save(r); await this.ctx.storage.setAlarm(this.next(r)); } // no email yet: the sale email goes out when the money arrives
      else if (!k.told && Date.now() - k.pending > 10 * DAY) { k.told = true; await this.save(r); await tell('Needs you: bank payment never arrived', 'Look it up in Stripe and write to the customer.'); }
      return null;
    }
    const odd = await compareOrder(this.env, k.id, k.lines).catch(e => `We could not read the order back from Stripe (${e?.message}).`) || (s.amount_total !== k.cart.today * 100 ? `They paid ${dollars(s.amount_total / 100)}, the order says ${dollars(k.cart.today)}.` : ''); return { s, odd };
  }
  /* ---------- something more, later ---------- */
  async addMore(request, r, path) {
    if (!r.paid || r.paid.odd) return json({ ok: false }, 409); const cart = () => addCart(r.addPicks, owns(r)), reply = () => cartJson(cart(), stripeOn(this.env));
    if (path === '/add/test-paid') { const c = cart(); if (!this.canPretend() || !c.today) return Response.redirect(`${r.origin}/add`, 303); await this.added(r, { test: true, at: Date.now(), today: c.today, cart: c }); return Response.redirect(`${r.origin}/add/paid`, 303); }
    let d; try { d = JSON.parse((await request.text()).slice(0, 300)); } catch { return json({ ok: false }, 400); }
    if (path === '/add/cart') { const x = item(d.key); if (!addable(owns(r)).includes(x)) return json({ ok: false, error: 'bad' }, 400); r.addPicks = pickOne(cart().lines.map(l => l.key), x, d.on); await this.save(r); return json({ ok: true, cart: reply() }); }
    if (path !== '/add/want') return json({ ok: false }, 404);
    const n0 = r.extras?.length || 0; if (r.add?.id && !r.add.closed) await this.settleAdd(r).catch(() => {}); if (r.add?.pending || (r.extras?.length || 0) > n0) return json({ ok: true }); // paid already, in another window
    const c = cart(); if (!c.today || d.today !== c.today) return json({ ok: false, error: 'changed', cart: reply() }, 409); if (!stripeOn(this.env)) return json({ ok: false, error: 'stripe' }, 502);
    const n = (r.add?.n || 0) + 1; if (n > 200) return json({ ok: false, error: 'many' }, 429);
    if (r.add?.id && !r.add.closed) try { await closeCheckout(this.env, r.add.id); } catch { await this.settleAdd(r).catch(() => {}); if (!r.add?.closed) return json(r.add?.id && !r.add.pending ? { ok: false, error: 'stripe' } : { ok: true }, r.add?.id && !r.add.pending ? 502 : 200); }
    r.add = { n, at: Date.now(), closed: true }; await this.save(r);
    try { const s = await openCheckout(this.env, { slug: r.slug, email: r.brief.email, customer: r.paid.customer, origin: r.origin, cart: c, n, add: true }); r.add = { n, at: Date.now(), id: s.id, cart: c, lines: s.lines }; await this.save(r); await this.ctx.storage.setAlarm(Math.min(await this.ctx.storage.getAlarm() || Infinity, this.next(r))); return json({ ok: true, ...(s.form ? { form: s.form } : { checkout: s.url }) }); }
    catch (e) { console.error('stripe', r.slug, 'add', e?.message); return json({ ok: false, error: 'stripe' }, 502); }
  }
  // Two requests can ask Stripe about the same bill at once, so it only counts while it is still the open one.
  async settleAdd(r) { const k = r.add, x = k?.id && !k.closed && await this.readBill(r, k); if (!x || r.add !== k || k.closed) return; k.closed = true; k.pending = 0; await this.added(r, { ...(x.odd ? { odd: x.odd } : {}), at: Date.now(), session: x.s.id, customer: x.s.customer, today: x.s.amount_total / 100, cart: k.cart }); }
  async added(r, x) { (r.extras ||= []).push(x); r.addPicks = []; await this.save(r); await this.tellPaid(r, x); }
  /* ---------- the full site ---------- */
  // Starts when the money is in and the form is finished, and again when they change an answer after that.
  wantKey(r) { return JSON.stringify([r.setup?.v && { ...r.setup.v, mail_to: undefined, box: undefined }, (r.setup?.files || []).filter(f => f.kind !== 'change').map(f => f.id), r.edit?.tabs, (r.asks || []).length]); }
  async startFull(r, again = false) {
    if (!aiOn(this.env)) return this.handWork(r);
    if (!r.paid || r.paid.odd || (!r.setup?.sent && !again) || !r.paid.cart.lines.some(l => l.key === 'web') || r.full?.status === 'building') return;
    const n = r.full?.n || 0; if (!again && (r.full?.key === this.wantKey(r) || n >= 4)) return; if (n >= 12) return;
    await this.keepShown(r); r.full = { ...r.full, memo: again ? null : r.full?.memo, status: 'building', n: n + 1, tries: 0, wait: 0, sent: again ? r.full?.sent : 0 }; await this.save(r); await this.ctx.storage.setAlarm(Date.now() + 500);
  }
  /* ---------- built by hand ---------- */
  // Paid and the form is finished: we hear about it once. Later edits to their answers only show on the order page.
  async handWork(r, done = false) {
    if (!r.paid || r.paid.odd || !r.setup?.sent || !r.paid.cart.lines.some(l => l.key === 'web')) return; const key = this.wantKey(r), w = r.work; if (w && w.key === key && !(done && w.changed > (w.told || 0))) return;
    if (w && w.key !== key) { w.changed = Date.now(); w.key = key; } const tell = (t, l) => mailOwner(this.env, `${t}: ${r.brief.business}`, [l], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).then(() => true, e => { console.error('email', r.slug, e?.message); return false; });
    if (!w) { r.work = { key, at: Date.now() }; await this.save(r); await tell(r.paid.cart.run ? 'Ready to take over' : 'Ready to build', r.paid.cart.run ? 'They pay for the monthly plan and finished their form. Who has their site and their web address is on the order page.' : `They paid and finished their form. We promised the full site by ${new Date(doneBy(r)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' })}. Everything they sent is on the order page.`); }
    else if (done) { w.told = Date.now(); await tell('They changed their answers', 'The newest answers are on the order page.'); } await this.save(r);
  }
  // put.mjs sends the files one by one and then says it is done. Only then the new version counts.
  async putHand(request, r, u, path) {
    const part = u.searchParams.get('part'), v = u.searchParams.get('v') || ''; if (!this.env.MEDIA || !PARTS.includes(part) || !/^[a-z0-9]{12}$/.test(v)) return json({ ok: false, error: 'part' }, 400);
    if (part === 'site' && !r.paid) return json({ ok: false, error: 'not_paid' }, 409); if ([r.hand?.[part]?.live?.v, r.hand?.[part]?.draft?.v].includes(v)) return json({ ok: false, error: 'again' }, 409); const at = folder(r.slug, part, v);
    if (path === '/hand/file') {
      const name = cleanFile(u.searchParams.get('name')), len = +request.headers.get('content-length') || 0; if (request.method !== 'PUT') return json({ ok: false }, 405); if (!name || !len || len > BIG) return json({ ok: false, error: name ? 'size' : 'name' }, 400);
      await this.env.MEDIA.put(at + name, request.body, { httpMetadata: { contentType: typeOf(name) } }); return json({ ok: true });
    }
    if (request.method !== 'POST') return json({ ok: false }, 405); let d; try { d = JSON.parse((await request.text()).slice(0, 60_000)); } catch { return json({ ok: false, error: 'json' }, 400); }
    const files = (Array.isArray(d?.files) ? d.files : []).map(cleanFile); if (!files.length || files.length > MOST || files.includes('') || !files.includes('index.html')) return json({ ok: false, error: 'files' }, 400);
    const have = new Set(await this.listHand(at)), gone = files.filter(f => !have.has(at + f)); if (gone.length) return json({ ok: false, error: 'missing', files: gone }, 400);
    const h = r.hand ||= {}, p = h[part] ||= {}; p.draft = { v, files, at: Date.now() };
    if (part === 'home') { if (['hand', 'approve', 'held'].includes(r.status)) { r.status = 'approve'; r.mail = { ...r.mail, ask: 0 }; } await this.ctx.storage.delete('shot'); }
    else { await this.keepShown(r); r.full = { ...(r.full?.hand ? r.full : { requests: [] }), status: 'ready', hand: p.draft, at: Date.now(), sent: r.full?.sent || 0, missing: [], broken: [], open: [], order: { left: [], pages: pagesOf(files).slice(1).map(pageName), hours: [], phone: '', address: '' }, brief: r.brief }; }
    await this.save(r); await this.clearHand(r, part, [p.draft.v, p.live?.v, r.full?.hand?.v, (await this.ctx.storage.get('live'))?.hand?.v]); if (part === 'home') await this.ctx.storage.setAlarm(Date.now() + 200);
    return json({ ok: true, look: part === 'home' ? `${r.origin}/approve?a=${r.admin}` : `${r.origin}/order?a=${r.admin}` });
  }
  async listHand(prefix) { const all = []; for (let cursor; ;) { const x = await this.env.MEDIA.list({ prefix, cursor }); all.push(...x.objects.map(o => o.key)); if (!x.truncated) return all; cursor = x.cursor; } }
  async clearHand(r, part, keep) { const at = folder(r.slug, part, '').slice(0, -1), old = (await this.listHand(at)).filter(k => !keep.includes(k.slice(at.length).split('/')[0])); for (let i = 0; i < old.length; i += 1000) await this.env.MEDIA.delete(old.slice(i, i + 1000)); }
  // Our OK on a home page. The first time the customer gets the email, and their 14 days start now, not when they asked.
  async sendHome(r) {
    const h = r.hand.home; h.live = h.draft; if (r.status !== 'ready') { r.status = 'ready'; r.came ??= r.at; r.at = Date.now(); r.mailTries = 0; } await this.save(r); await this.ctx.storage.setAlarm(Date.now());
  }
  // Before their price changes: a bill that is open with the old one is closed. False when they are paying it right now.
  async closeBill(r) {
    if (taken(r)) return false; if (!r.checkout?.id || r.checkout.closed) return true;
    await this.settle(r).catch(() => {}); if (taken(r)) return false; if (!r.checkout.closed) try { await closeCheckout(this.env, r.checkout.id); r.checkout.closed = true; } catch { return false; } return true;
  }
  async priced(r) { r.came ??= r.at; r.at = Date.now(); await this.save(r); await this.ctx.storage.setAlarm(Math.min(await this.ctx.storage.getAlarm() || Infinity, this.next(r))); }
  // Their own website is fine: only the monthly plan, nothing to build. Or back to a new website.
  async setRun(r, on) { if (r.status !== 'hand' || r.hand?.home || taken(r)) return 'kindno'; if (!await this.closeBill(r)) return 'pricepaid'; r.run = on; await this.priced(r); return 'kind'; }
  // A different one-time price for one customer, for a rebuild or a big project.
  async setPrice(r, text) {
    const usd = +String(text || '').replace(/[$,\s]/g, ''); if (!Number.isInteger(usd) || usd < 1 || usd > MOST_PRICE) return 'priceno'; if (!await this.closeBill(r)) return 'pricepaid'; r.price = usd; await this.priced(r); return 'price';
  }
  // One file of a version, or null when there is no such page.
  async handFile(r, part, f, path, request, o) {
    if (!['GET', 'HEAD'].includes(request.method)) return json({ ok: false }, 405); let m; try { m = findFile(f.files, path); } catch { return null; } if (!m) return null; if (m.go !== undefined) return new Response(null, { status: 302, headers: { location: `${o.at}${m.go}` } });
    const page = m.name.endsWith('.html'), tag = `"${f.v}"`; if (!page && request.headers.get('if-none-match')?.includes(tag)) return new Response(null, { status: 304, headers: { etag: tag } });
    const range = page || request.method === 'HEAD' ? null : request.headers.get('range'), x = await this.env.MEDIA.get(folder(r.slug, part, f.v) + m.name, range ? { range: request.headers } : {}); if (!x) return null;
    if (page) return dress(siteHtml(await x.text(), 200), { ...o, path: m.name.replace(/index\.html$/, '') });
    const off = x.range?.offset ?? 0, len = x.range?.length ?? x.size;
    return new Response(x.body, { status: range ? 206 : 200, headers: { 'content-type': typeOf(m.name), 'cache-control': o.live ? 'public, max-age=300' : 'no-cache', etag: tag, 'x-content-type-options': 'nosniff', 'accept-ranges': 'bytes', 'content-length': String(len), ...(range ? { 'content-range': `bytes ${off}-${off + len - 1}/${x.size}` } : {}), ...(/svg/.test(m.name) ? { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}) } });
  }
  async fullSite(r) {
    const f = r.full; if (f.wait > Date.now()) return; f.tries++; f.wait = 0; await this.save(r);
    const from = f.change, stop = why => Object.assign(f, { status: 'ready', requests: [...f.requests, { asked: f.fix, state: 'cannot', note: why, ...(from ? { change: from } : {}) }], fix: '', change: 0, memo: null, at: Date.now() }); // the site itself stays as it was
    if (!await ledger(this.env).reserve(r.slug)) { if (f.fix) stop('The monthly AI spending cap is reached.'); else { f.status = 'failed'; f.why = 'The monthly AI spending cap is reached.'; } } else
      try { r.full = await this.buildFull(r); this.nextNeeds(r); } catch (e) {
        if (e?.pause) { f.tries--; f.wait = Date.now() + 500; await this.save(r); return; }
        console.error('full site', r.slug, f.tries, e?.name, e?.message); if (e?.usd) { r.usd += e.usd; await ledger(this.env).spent(e.usd); }
        if (f.tries < 3) f.wait = Date.now() + 20_000 * f.tries; else if (f.fix) stop(`The AI stopped: ${String(e?.message || e).slice(0, 160)}`); else { f.status = 'failed'; f.why = `It did not finish after 3 tries. ${String(e?.message || e).slice(0, 160)}`; }
      } finally { await ledger(this.env).release(r.slug); }
    const change = from && (r.changes || []).find(c => c.id === from); if (change && r.full.status === 'ready') change.state = 'check';
    await this.save(r); const x = r.full, left = leftOf(x), round = (x.requests || []).filter(q => change ? q.change === from : !q.settled);
    const they = change ? [`They asked for this on ${new Date(change.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' })}: ${change.text}`] : [];
    if (x.status === 'failed' || x.status === 'ready' && left.length) await mailOwner(this.env, `Needs you: ${r.brief.business}`, [x.status === 'failed' ? `Their full site is not built. ${x.why}` : `Their full site is built, but some of what they asked for still needs a person. ${x.sent ? 'The customer still sees the version from before.' : 'The customer has not been told it is done.'}`, ...they, ...left.slice(0, 12)], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).catch(e => console.error('email', r.slug, e?.message));
    // Every finished site waits for our OK, also when every change is in. SITES_WAIT = "0" lets the ones with nothing open go out by themselves.
    if (x.status === 'ready' && !left.length && x.key === this.wantKey(r)) { if (this.env.SITES_WAIT === '0') await this.sendLive(r); else await mailOwner(this.env, `Waiting for your OK: ${r.brief.business}`, [change ? 'The change they asked for is in. Look at it, then press the button. Until you do, visitors see the site from before.' : 'Their full site is built and every change they asked for is in. Look at it, then press the button. They hear nothing until you do.', ...they, ...round.slice(0, 12).map(q => q.state === 'other' ? `Done another way: ${q.asked}: ${q.note}` : `Done: ${q.asked}`)], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).catch(e => console.error('email', r.slug, e?.message)); }
    if (x.status === 'ready' && x.key !== this.wantKey(r)) await this.startFull(r); await this.nextChange(r);
  }
  // Our OK: the version we looked at is the one they see, until the next OK. The email goes out the first time only.
  async sendLive(r) {
    const f = r.full, d = r.domain?.seen ? r.domain : null; if (f.ok >= f.at) return;
    const news = (r.changes || []).filter(c => c.state === 'check'), mine = f.requests.filter(q => news.some(c => c.id === q.change));
    try {
      if (!f.sent) { if (d) this.dates(r); await mailLive(this.env, r, this.siteLink(r), null, d?.host, false, this.inbox(r)); f.sent = Date.now(); if (d) d.told = f.sent; } else if (news.length) await mailChanged(this.env, r, this.siteLink(r), mine);
      for (const c of news) { const q = mine.filter(x => x.change === c.id && !['done', 'other'].includes(x.state)), need = q.filter(x => x.need); c.state = need.length ? 'ask' : q.length ? 'open' : 'done'; c.done = Date.now(); c.need = need.map(x => x.tell || x.note).filter(Boolean).join(' '); }
      f.ok = Date.now(); leftOf(f, true); await this.ctx.storage.put('live', f); r.report ??= { from: dayOf(Date.now()), next: this.reportAt() }; await this.save(r); if (d?.told) await this.goLive(r);
    } catch (e) { console.error('email', r.slug, 'live', e?.message); }
  }
  /* ---------- the monthly plan ---------- */
  // Their site is live and they were told: from now on they pay every month. The dates are worked out first, because the email says them.
  dates(r) {
    const w = r.plan ??= {}; if (w.live || r.paid?.subscription) return; const now = Date.now(), late = !onHold(r) && doneBy(r) > 0 && doneBy(r) < now;
    w.late = late; w.free = r.free ?? late; w.first = w.free ? monthAfter(now) : now + 3600_000;
  }
  async goLive(r) { const w = r.plan; if (!r.paid || r.paid.odd || r.paid.subscription || !r.paid.cart.monthly || !w?.first || w.live) return; w.live = Date.now(); await this.save(r); await this.beginPlan(r); }
  async beginPlan(r) {
    const w = r.plan; if (!w?.live || w.started || w.stuck || r.paid.subscription || this.starting) return; this.starting = true;
    try {
      if (!r.paid.test) { w.n = (w.n || 0) + 1; w.tries = (w.tries || 0) + 1; await this.save(r); if (!r.paid.intent || !stripeOn(this.env)) throw new Error('There is no Stripe payment to go on.'); r.paid.subscription = await startPlan(this.env, { slug: r.slug, customer: r.paid.customer, intent: r.paid.intent, cart: r.paid.cart, first: w.first, n: w.n }); }
      w.started = Date.now(); w.why = ''; w.next = Date.now() + (this.env.DEV === '1' && +this.env.PLAN_CHECK_MS || DAY);
    } catch (e) {
      console.error('plan', r.slug, e?.message); w.why = String(e?.message || e).slice(0, 200); w.next = Date.now() + [10, 60, 360][w.tries - 1] * 60_000;
      if (w.tries > 3) { w.stuck = Date.now(); await mailOwner(this.env, `Needs you: the monthly plan did not start for ${r.brief.business}`, ['Their site is live, but Stripe did not start their monthly payments after 4 tries.', w.why], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).catch(x => console.error('email', r.slug, x?.message)); }
    } finally { this.starting = false; await this.save(r); await this.ctx.storage.setAlarm(Math.min(await this.ctx.storage.getAlarm() || Infinity, this.next(r))); }
  }
  async resume(r) { const w = onHold(r); if (w) { w.to = Date.now(); await this.save(r); } }
  inbox(r) { return boxOf(r, answers(r.brief, orderOf(r), this.answers(r)).box, this.mailTo(r)); }
  siteLink(r) { return r.paid?.cart.run && !r.full?.ok && theirSite(r) || (r.domain?.seen ? `https://${r.domain.host}/` : `${r.origin}/site/`); }
  /* ---------- their own web address ---------- */
  // The steps on our order page: which address it is, does it open yet, take it off, a change we finished by hand, their numbers so far.
  async orderStep(r, what, request) {
    const form = await request.formData().catch(() => new FormData());
    if (what === 'address') {
      const host = cleanHost(form.get('host')); if (!ownable(host, this.env)) return 'bad'; if (r.domain?.host === host) return '';
      if (!await ledger(this.env).claim(host, r.slug)) return 'taken'; r.domain = { host, at: Date.now(), next: Date.now() + LOOK }; await this.save(r); await this.ctx.storage.setAlarm(this.next(r)); return 'on';
    }
    // Their email at that address: its name, who handles the domain's email today, and a person saying it works.
    if (what === 'box') { const name = cleanBox(form.get('box')); if (!name) return 'boxbad'; if (name !== this.inbox(r)?.name) { r.box = { ...r.box, name, on: 0 }; await this.save(r); } return 'boxname'; }
    if (what === 'boxlook' && r.domain) { const mx = await lookMx(r.domain.host, this.env); r.box = { ...r.box, name: this.inbox(r)?.name || '', mx: { ...mx, at: Date.now(), host: r.domain.host } }; await this.save(r); return 'boxlook'; }
    if (what === 'boxon') { const b = this.inbox(r); if (!b?.at || b.loop) return 'boxbad'; r.box = { ...r.box, name: b.name, on: Date.now(), to: b.to }; await this.save(r); return 'boxon'; }
    if (what === 'hold' && !onHold(r) && doneBy(r)) { (r.waits ||= []).push({ from: Date.now() }); await this.save(r); return '#clock'; }
    if (what === 'resume') { await this.resume(r); return '#clock'; }
    if (what === 'free' || what === 'notfree') { if (!r.plan?.live) { r.free = what === 'free'; await this.save(r); } return '#plan'; }
    if (what === 'plan') { if (r.plan?.live || r.full?.ok && !r.domain) { this.dates(r); r.plan.live ||= Date.now(); r.plan.stuck = 0; r.plan.tries = 0; await this.beginPlan(r); } return '#plan'; }
    if (what === 'check' && r.domain) { await this.look(r); return r.domain.seen ? 'open' : 'notyet'; }
    if (what === 'unaddress' && r.domain) { await ledger(this.env).disconnect(r.slug); r.domain = null; if (r.box) r.box = { name: r.box.name }; await this.save(r); return 'off'; }
    if (what === 'report' && r.full?.ok) { const from = r.report?.from || dayOf(Date.now()), to = dayOf(Date.now() + DAY); await mailReport(this.env, r, this.reportData(r, from, to), true); return 'report'; }
    const c = what === 'finished' && (r.changes || []).find(x => x.id === +form.get('id') && x.state === 'open'); if (c) { if (r.full?.hand && !(r.full.ok >= r.full.at)) await this.sendLive(r); await mailChanged(this.env, r, this.siteLink(r), [{ asked: c.text, state: 'done', note: '' }]); c.state = 'done'; c.done = Date.now(); await this.save(r); }
    return '';
  }
  // Opens their address the way a visitor would and looks for our mark. Every half hour for four days, then we are told once.
  async look(r) {
    const d = r.domain; if (!d) return;
    if (!d.seen) try { const x = await fetch(`https://${d.host}/robots.txt`, { redirect: 'manual', signal: AbortSignal.timeout(8000) }); if (x.headers.get('x-site') === d.host) d.seen = Date.now(); } catch { /* not there yet */ }
    if (r.domain !== d) return; d.next = Date.now() + LOOK;
    if (d.seen) await this.tellLive(r); else if (Date.now() - d.at > GIVE_UP) { await mailOwner(this.env, `Needs you: ${d.host} does not open yet`, [`We connected it to the site of ${r.brief.business} four days ago and it still does not open. Check the steps on the order page.`], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).then(() => { d.next = 0; }, e => console.error('email', r.slug, e?.message)); }
    await this.save(r);
  }
  async watchAddress(r) { const d = r.domain; if (!d || d.told || !d.next || Date.now() < d.next) return; await this.look(r); const at = this.next(r), set = await this.ctx.storage.getAlarm(); if (!set || set > at) await this.ctx.storage.setAlarm(at); }
  // "Your website is live": once, when their address opens and we said yes to the site.
  async tellLive(r) { const d = r.domain; if (!d?.seen || d.told || !await this.shown(r)) return; try { d.told = Date.now(); this.dates(r); await mailLive(this.env, r, `https://${d.host}/`, null, d.host, true, this.inbox(r)); await this.goLive(r); } catch (e) { d.told = 0; console.error('email', r.slug, 'address', e?.message); } }
  // Everything a visitor of their address can reach. The preview, the order and the forms of ours are not among it.
  async ownAddress(request, r, u, path, host) {
    const mark = x => { const y = new Response(x.body, x); y.headers.set('x-site', host); return y; }, d = r?.domain?.host === host ? r.domain : null, f = d && await this.shown(r), txt = (s, type = 'text/plain') => mark(new Response(s, { headers: { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'public, max-age=3600' } }));
    if (d && !d.seen) { d.seen = Date.now(); d.next = Date.now(); await this.save(r); await this.ctx.storage.setAlarm(Date.now() + 500); }
    if (!f) return path === '/robots.txt' ? txt('User-agent: *\nDisallow: /\n') : mark(html(plainPage('Nothing here yet', 'This address is being set up. Please come back soon.'), 404));
    if (path === '/message') return this.message(request, r, '', host);
    if (path === '/tap') { const k = request.method === 'POST' && +(request.headers.get('content-length') || 0) < 20 && await request.text(); if (TAPS.includes(k) && person(request)) this.add(k); return new Response(null, { status: 204 }); }
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    if (f.hand) {
      if (path === '/robots.txt' || path === '/sitemap.xml') return path === '/robots.txt' ? txt(rootFiles({}, { domain: host, pages: [] })['robots.txt']) : txt(sitemap(f.hand.files, host), 'application/xml');
      const h = await this.handFile(r, 'site', f.hand, path, request, { at: `https://${host}/`, send: '/message', live: true, host }), x = mark(h || html(plainPage('That page is not here', 'Start again from the home page.', '/'), 404));
      if (h?.status === 200 && /html/.test(x.headers.get('content-type'))) { x.headers.delete('x-robots-tag'); x.headers.set('cache-control', 'no-cache'); x.headers.set('referrer-policy', 'strict-origin-when-cross-origin'); if (request.method === 'GET') await this.count(request, pageName(path.replace(/^\//, '')), host).catch(e => console.error('count', r.slug, e?.message)); } return x;
    }
    const order = { ...f.order, domain: host }, root = rootFiles(f, order)[path.slice(1)]; if (root) return txt(root, path.endsWith('.xml') ? 'application/xml' : 'text/plain');
    if (/^\/media\/(\d+|logo)$/.test(path)) return this.media(r, path.slice(7), +u.searchParams.get('w') || 0, request, f.brief);
    const go = to => Response.redirect(`https://${host}${to}${u.search}`, 301); if (path.endsWith('/index.html')) return go(path.slice(0, -10));
    const es = !!f.es && /^\/es(\/|$)/.test(path), want = (es ? path.slice(3) : path).replace(/^\/|\/$/g, ''), c = siteContext(f, order, f.site, { base: '', live: true, lang: es ? 'es' : 'en' }), page = c.brief.pages.find(p => (p === 'Home' ? '' : pageSlug(p)) === want);
    if (page && !path.endsWith('/')) return go(`${path}/`);
    const h = page ? drawPage(f, c, page) : lostPage(c), x = mark(siteHtml(es ? toSpanish(h, f.es, '', host) : h, page ? 200 : 404)); if (page) x.headers.delete('x-robots-tag'); x.headers.set('cache-control', 'no-cache'); x.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
    if (page && request.method === 'GET') await this.count(request, page, host).catch(e => console.error('count', r.slug, e?.message)); return x;
  }
  /* ---------- the monthly report ---------- */
  get stats() { if (!this.hasStats) { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS hits(day TEXT, what TEXT, n INTEGER, PRIMARY KEY(day, what)); CREATE TABLE IF NOT EXISTS today(who TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS word(day TEXT PRIMARY KEY, word TEXT)'); this.hasStats = true; } return this.ctx.storage.sql; }
  add(what) { const day = dayOf(Date.now()); if (this.stats.exec('SELECT n FROM hits WHERE day = ? AND what = ?', day, what).toArray()[0]?.n >= 20_000) return; this.stats.exec('INSERT INTO hits VALUES(?, ?, 1) ON CONFLICT(day, what) DO UPDATE SET n = n + 1', day, what); }
  async count(request, page, host) {
    if (!person(request)) return; const day = dayOf(Date.now()), q = this.stats; let word = q.exec('SELECT word FROM word WHERE day = ?', day).toArray()[0]?.word;
    if (!word) { q.exec('DELETE FROM today'); q.exec('DELETE FROM word'); q.exec('DELETE FROM hits WHERE day < ?', dayOf(Date.now() - 400 * DAY)); word = token(); q.exec('INSERT INTO word VALUES(?, ?)', day, word); }
    const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${word} ${request.headers.get('cf-connecting-ip') || ''} ${request.headers.get('user-agent')}`)), who = [...new Uint8Array(raw).slice(0, 9)].map(x => x.toString(16).padStart(2, '0')).join('');
    this.add('page'); this.add(`p:${page}`); if (!q.exec('INSERT OR IGNORE INTO today VALUES(?)', who).rowsWritten) return; this.add('visit'); const from = cameFrom(request.headers.get('referer'), host); if (from) this.add(`from:${from}`);
  }
  statsSince(from, to = '9999') { const n = sum(this.stats.exec('SELECT what, sum(n) n FROM hits WHERE day >= ? AND day < ? GROUP BY what', from, to).toArray()); return { ...n, messages: this.box.exec('SELECT at FROM messages WHERE junk = 0 AND test = 0').toArray().filter(x => dayOf(x.at) >= from && dayOf(x.at) < to).length }; }
  reportData(r, from, to) { const p = period(from, to), prev = r.report?.last; return { p, now: this.statsSince(from, to), before: p.whole && prev && prev.to === from && prev.days >= 28 ? prev : null, changes: (r.changes || []).filter(c => c.state === 'done' && dayOf(c.done) >= from && dayOf(c.done) < to).map(c => c.text), link: this.siteLink(r) }; }
  // On the first of the month, about the month before. A site that has been up for less than a week waits for the next one.
  reportAt() { return this.env.DEV === '1' && +this.env.REPORT_MS ? Date.now() + +this.env.REPORT_MS : nextFirst(Date.now()); }
  async monthly(r) {
    const t = r.report; if (!t || Date.now() < t.next) return; const quick = this.env.DEV === '1' && +this.env.REPORT_MS, to = quick ? dayOf(Date.now() + DAY) : dayOf(Date.now()).slice(0, 8) + '01', d = this.reportData(r, t.from, to);
    if (r.plan?.ended || !await this.shown(r) || d.p.days < 7 && !quick) t.next = this.reportAt();
    else try { await mailReport(this.env, r, d); r.report = { from: to, next: this.reportAt(), sent: Date.now(), last: { ...d.now, to, days: d.p.days } }; } catch (e) { console.error('email', r.slug, 'report', e?.message); t.next = Date.now() + 3 * 3600_000; }
    await this.save(r); const at = this.next(r), set = await this.ctx.storage.getAlarm(); if (!set || set > at) await this.ctx.storage.setAlarm(at);
  }
  /* ---------- small changes after the site is theirs ---------- */
  loose(r) { const sent = new Set((r.changes || []).flatMap(c => c.files)); return (r.setup?.files || []).filter(f => f.kind === 'change' && !sent.has(f.id)); } // added to the box, not sent yet
  async askChange(request, r) {
    if (!r.paid || !r.paid.cart.run && !await this.shown(r)) return json({ ok: false }, 409); if (r.plan?.ended) return json({ ok: false, error: 'ended' }, 409);
    const raw = await request.text(); if (raw.length > 8000) return json({ ok: false }, 413); let d; try { d = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
    const text = String(d?.text || '').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, 1500), all = r.changes ||= [], files = this.loose(r).map(f => f.id); if (!text) return json({ ok: false, error: 'empty' }, 400);
    if (all.at(-1)?.text === text && Date.now() - all.at(-1).at < 600_000) return json({ ok: true }); // a double tap
    if (all.filter(c => ['new', 'making'].includes(c.state)).length >= 5 || all.filter(c => Date.now() - c.at < 30 * DAY).length >= 20) return json({ ok: false, error: 'many' }, 429);
    for (const c of all) if (c.state === 'ask') c.state = 'answered'; all.push({ id: (all.at(-1)?.id || 0) + 1, at: Date.now(), text, files, state: 'new' }); await this.save(r); await this.nextChange(r); return json({ ok: true });
  }
  async nextChange(r) { const c = (r.full?.status === 'ready' || !r.full && r.paid?.cart.run && !aiOn(this.env)) && (r.changes || []).find(x => x.state === 'new'); if (!c) return;
    if (!aiOn(this.env)) { c.state = 'open'; await this.save(r); await mailOwner(this.env, `Change asked: ${r.brief.business}`, [c.text, `We promised it by ${new Date(editDue(c.at)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' })}.`, ...(c.files.length ? [`${c.files.length} ${c.files.length > 1 ? 'files' : 'file'} came with it.`] : [])], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).catch(e => console.error('email', r.slug, e?.message)); return this.nextChange(r); }
    c.state = 'making'; await this.startFix(r, c.text, c); }
  /* ---------- messages from visitors of the finished site ---------- */
  get box() { if (!this.hasBox) { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, at INTEGER, data TEXT, test INTEGER, junk INTEGER, mailed INTEGER DEFAULT 0, tries INTEGER DEFAULT 0, next INTEGER DEFAULT 0)'); this.hasBox = true; } return this.ctx.storage.sql; }
  async message(request, r, base, own = '') {
    const nice = (request.headers.get('accept') || '').includes('json'), say = (ok, error, status) => nice ? json(ok ? { ok: true } : { ok: false, error }, status) : html((own ? plainPage : notePage)(ok ? 'Thank you' : 'That did not send', ok ? 'Your message was sent.' : error === 'phone' ? 'Go back and check the phone number, it needs 10 digits.' : 'Go back and try again in a minute.', own ? '/' : `${base}/site/`), status);
    if (request.method !== 'POST') return Response.redirect(own ? `https://${own}/` : `${r.origin}/site/`, 303);
    const live = await this.shown(r), ours = same(/(?:^|; )o=([^;]+)/.exec(request.headers.get('cookie') || '')?.[1] || '', r.admin), test = new URL(request.url).searchParams.has('t'); if (test ? !ours || !r.full : !live) return say(false, 'closed', 404);
    if (+(request.headers.get('content-length') || 0) > 40_000) return say(false, 'size', 413); const raw = await request.arrayBuffer(); if (raw.byteLength > 40_000) return say(false, 'size', 413);
    let form; try { form = await new Response(raw, { headers: { 'content-type': request.headers.get('content-type') || '' } }).formData(); } catch { return say(false, 'form', 400); }
    const m = readMessage(form); if (m.trap) return say(true, '', 200); if (m.error) return say(false, m.error, 400); // a robot filled the hidden box: it hears yes and nothing happens
    const now = Date.now(), data = JSON.stringify(m), who = request.headers.get('cf-connecting-ip') || 'none', seen = this.seen ||= new Map(), mine = (seen.get(who) || []).filter(t => now - t < 600_000);
    if (this.box.exec('SELECT 1 FROM messages WHERE data = ? AND at > ? LIMIT 1', data, now - 600_000).toArray().length) return say(true, '', 200); // a double tap
    const today = this.box.exec('SELECT count(*) c FROM messages WHERE at > ?', now - DAY).one().c; if (mine.length >= 5 || today >= 300) return say(false, 'many', 429); seen.set(who, [...mine, now]); if (seen.size > 2000) seen.clear();
    this.box.exec('DELETE FROM messages WHERE at < ?', now - KEEP); this.box.exec('INSERT INTO messages(at, data, test, junk) VALUES(?, ?, ?, ?)', now, data, +test, +(m.junk || today >= 100));
    const at = await this.ctx.storage.getAlarm(); if (!at || at > now + 100) await this.ctx.storage.setAlarm(now + 100); return say(true, '', 200);
  }
  waiting() { if (!this.rec?.full) return []; const x = this.box.exec('SELECT min(next) n FROM messages WHERE mailed = 0 AND junk = 0').one().n; return x === null ? [] : [Math.max(Date.now() + 500, x)]; }
  mailTo(r) { const v = (r.setup?.v?.mail_to || '').trim(); return MAIL.test(v) ? v : r.brief.email; }
  async mailMessages(r) {
    if (!r.full) return; const to = this.mailTo(r);
    for (const x of this.box.exec('SELECT * FROM messages WHERE mailed = 0 AND junk = 0 AND next <= ? ORDER BY id LIMIT 20', Date.now()).toArray()) {
      try { if (this.env.DEV === '1' && x.tries < +(this.env.VISITOR_FAILS || 0)) throw new Error('pretend failure'); await mailVisitor(this.env, r, JSON.parse(x.data), x.at, to, !x.test); this.box.exec('UPDATE messages SET mailed = ? WHERE id = ?', Date.now(), x.id); }
      catch (e) { console.error('email', r.slug, 'visitor', e?.message); this.box.exec('UPDATE messages SET tries = tries + 1, next = ? WHERE id = ?', Date.now() + AGAIN[Math.min(x.tries, AGAIN.length - 1)] * (this.env.DEV === '1' ? 1000 : 60_000), x.id);
        if (x.tries === 2) await mailOwner(this.env, `Needs you: ${r.brief.business} is not getting its messages`, [`A visitor wrote through their website and our email to ${to} keeps failing. The message is saved on the order page, and we keep trying.`], [['Open the order', `${r.origin}/order?a=${r.admin}`]]).catch(() => {}); }
    }
  }
  // For our own page: how many came in, and the ones that did not reach the owner.
  mailbox(r) { if (!r.full) return null; const n = this.box.exec('SELECT count(*) c, max(at) at FROM messages WHERE junk = 0 AND test = 0').one(); return { n: n.c, last: n.at, stuck: this.box.exec('SELECT at, data, junk FROM messages WHERE junk = 1 OR (mailed = 0 AND tries > 0) ORDER BY id DESC LIMIT 20').toArray().map(x => ({ at: x.at, junk: !!x.junk, ...JSON.parse(x.data) })) }; }
  async shown(r) { return await this.ctx.storage.get('live') || (r.full?.sent && r.full.status === 'ready' ? r.full : null); }
  async keepShown(r) { if (r.full?.sent && r.full.status === 'ready' && !await this.ctx.storage.get('live')) await this.ctx.storage.put('live', r.full); }
  async buildFull(r) {
    if (r.full.fix) return this.fixFull(r);
    const env = this.env, ai = getAi(env), t0 = Date.now(), book = ledger(env), key = this.wantKey(r), mine = this.answers(r), v = answers(r.brief, orderOf(r), mine); v.notes = this.wrote(r, v); const pagesOf = socials(v), social = pagesOf.links, story = (v.story || '').trim();
    const memo = r.full.memo?.key === key ? r.full.memo   : r.full.memo = { key, usd: 0 }, step = async (k, f) => { if (!memo[k]) { const x = await f(); await pay(x.usd); memo[k] = x.data; await this.save(r); } return memo[k]; }; // a second try never pays twice for the parts that worked
    const pay = async x => { memo.usd = (memo.usd || 0) + x; r.usd += x; if (x) await book.spent(x); };
    // Their new photos join the ones they sent before. A new logo replaces the one we drew.
    const files = mine.files, from = r.brief.media.length, brief = { ...r.brief, media: [...r.brief.media, ...files.filter(x => x.kind === 'photo' || x.kind === 'change' && (r.changes || []).some(c => c.files.includes(x.id))).map(x => ({ key: x.key, type: x.type, name: x.name, section: '', note: '' }))] }, logo = files.find(x => x.kind === 'logo');
    if (logo) { brief.logoKey = logo.key; const i = await readLogo(env, logo.key); if (i) brief.logo = { plate: i.plate, clear: i.clear, light: i.light }; }
    const given = { phone: v.phone, address: v.address, hours: v.hours, notes: v.notes, story, domain: v.domain, email: r.brief.email }, first = cleanOrder(given, brief, r.spec, r.edit?.tabs), list = v.list.trim() && v.list.trim() !== mine.list.trim() ? v.list : '';
    const said = [v.notes, story, v.social_ig, v.social_fb, v.social_more, ...social.map(l => l.url), list, v.hours, v.address, v.phone, brief.about, brief.business, brief.city].join(' \n ').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' '), known = `${siteKnown(brief, first, r.edit, r.site)} | ${knownText({ business: `${v.notes} ${story} ${list}`, city: '', trade: '', about: '', pages: [], media: [] })}`;
    const before = context({ brief, spec: r.spec, edit: r.edit || {}, owner: true }), was = Object.fromEntries(['hero', 'about', 'end'].map(k => [k, before.photos[k]?.alt || '']));
    let plan = null, out = { spec: r.spec, brief, tabs: r.edit?.tabs, photos: {}, wishes: [], phone: '' };
    if (v.notes || list || brief.media.length > from) {
      plan = await step('plan', async () => ai.plan({ prompt: planPrompt({ brief, spec: r.spec, tabs: r.edit?.tabs, uploads: brief.media.map((m, n) => ({ ...m, n })), order: first, was, asks: v.notes, list, social }), images: brief.media.length ? await this.aiImages({ media: brief.media }, brief.media.length > from ? from : 0) : [] })); out = carryOut(plan, { brief, spec: r.spec, tabs: r.edit?.tabs, known, said });
    }
    if (social.length || story) out.spec = structuredClone(out.spec);
    if (social.length) { const l = out.spec.links ||= []; l.push(...social.filter(x => !l.some(y => samePage(x.url, y.url)))); }
    if (story && !out.did?.has('words:about.text')) { // their story in the about section: cleaned up when that adds nothing, else in their own words
      const s = await step('story', () => ai.story({ business: brief.business, trade: brief.trade, story })), fits = s.text?.trim() && !wrong(`${s.title} ${s.text}`, known, said).length;
      Object.assign(out.spec.about, { title: (fits && tidy(s.title, 50).replace(/\.$/, '')) || 'How we started', text: tidy(fits ? s.text : story, 430) }); }
    let requests = [], missing = [], broken = []; const left = [];
    const edit = { ...r.edit, tabs: out.tabs, photos: { ...r.edit?.photos, ...out.photos } }, order = cleanOrder({ ...given, phone: out.phone || given.phone, hours: out.hours?.length ? out.hours : given.hours, address: out.address || given.address, wishes: out.wishes, noPhone: out.noPhone }, out.brief, out.spec, out.tabs), x = { brief: out.brief, spec: out.spec, edit }, sb = siteBrief(out.brief, order), home = homeOf(x);
    const w = await step('site', () => ai.writeSite({ brief: sb, order, home, site: r.site })), safe = safeSite(sb, order, home), site = await step('words', async () => {
      const site = normalizeSite(structuredClone(w), sb, order, home), lines = Object.fromEntries(siteLines(site));
      const seen = await ai.readFacts({ brief: { ...sb, about: [sb.about, v.notes, story, list, v.hours, v.address].filter(Boolean).join('\n') }, site: r.site, lines }); await pay(seen.usd);
      const bad = new Map(auditSite(site, known).map(l => [l.path, l.why])); for (const q of seen.unsupported) if (lines[q.path]) bad.set(q.path, [...(bad.get(q.path) || []), tidy(q.why, 160)]);
      if (bad.size) { const fix = await ai.rewrite({ brief: sb, bad: [...bad].map(([path, why]) => ({ path, text: lines[path], problems: why })) }); await pay(fix.usd); const done = new Set(); for (const l of fix.lines) if (bad.has(l.path) && l.text.trim()) { setLine(site, l.path, tidy(l.text, 480)); done.add(l.path); }
        const still = new Set(auditSite(site, known).map(l => l.path)); for (const p of bad.keys()) if (!done.has(p)) still.add(p); dropLines(site, [...still], safe); }
      return { usd: 0, data: site };
    });
    const o = { base: '/s', assets: '' }, pages = siteFiles(x, order, site, o);
    if (plan) { // is every change really there, in the words, the settings and the pictures? What is not goes to the builder.
      prove(plan, out, pages); const ctx = siteContext(x, order, site, o);
      const chk = await step('check', async () => { const pics = []; for (const d of ['phone', 'computer']) { const s = await this.shoot(r, x, order, site, [], 'Home', d); if (!s) break; pics.push(...s.pics); for (const l of s.probe?.layout || []) left.push(`On the ${d}: ${l.why}`); }
        const c = await ai.checkChanges({ pics, owner_wrote: v.notes, their_form_answers: { phone: v.phone, address: v.address, hours: v.hours, domain: v.domain, how_they_started: story || null, social_pages: social.map(l => l.url) }, services_from_form: list || null, requests: plan.requests.map((q, n) => ({ n, asked: q.asked })), before: { home: wordsOf(renderPage(before, 'Home')).slice(0, 9000), settings: { ...settingsOf(r.spec, first), photos: was } }, after: { ...this.words(pages), settings: { ...settingsOf(out.spec, order), ...(out.spanish ? { spanish_pages: order.pages.length + 1 } : {}), photos: Object.fromEntries(['hero', 'about', 'end'].map(k => [k, ctx.photos[k]?.alt || (ctx.photos[k] ? 'a photo they sent' : '')])), only_their_photos: !!out.brief.ownOnly } } }); return c; });
      requests = score(plan, out, chk.results); for (const q of requests) if (/they paid for \d+ pages/.test(q.note) && q.state !== 'done') q.need = true;
      if (list && out.missed.has('services')) requests.push({ asked: 'The list of services on the form', state: 'custom', note: out.missed.get('services') });
      requests.push(...chk.missing.slice(0, 8).map(t => ({ asked: tidy(t, 300), state: 'custom', note: '' })), ...chk.broken.slice(0, 8).map(t => ({ asked: tidy(t, 300), state: 'custom', note: 'Something went wrong here while the other changes were made. Put it right, or answer fine when the page is already as they asked.', slip: true })));
      const jobs = requests.map((q, n) => ({ ...q, n })).filter(q => q.state !== 'done' && !q.need); if (jobs.length) { const st = await this.make(r, { x, order, site, jobs, wrote: v.notes, known, said, key, pay, t0 }); this.scored(requests, jobs, st); x.made = st.kept; broken = st.flags.map(t => `Look at this: ${tidy(t, 240)}`); }
      broken.push(...requests.filter(q => q.slip && !['done', 'other'].includes(q.state)).map(q => `Look at this: ${q.asked}`)); requests = requests.filter(q => !q.slip);
    }
    for (const u of pagesOf.unclear) requests.push({ asked: u.label === 'other' ? 'One of your social pages' : `Your ${u.label} page`, state: 'other', note: `We could not tell which page "${u.typed}" is, so it is not on your site yet. Paste its link on your form and it shows up.` });
    if (out.spanish) { // last, from the finished pages, so both versions say the same
      const list = phrases(siteFiles({ ...x, es: {} }, order, site, o), [sb.business]), w = await step('spanish', async () => { const t = await translate(q => ai.spanish(q), list, sb.business); return { usd: t.usd, data: t }; });
      if (w.left.length <= list.length / 20) x.es = w.words; else plan.requests.forEach((q, i) => { if (q.steps.includes('spanish')) Object.assign(requests[i], { state: 'cannot', note: 'The translation did not pass our checks. Build it again.' }); });
      if (x.es && w.left.length) left.push(`Still in English on the Spanish pages: ${w.left.slice(0, 6).join(' / ')}`); }
    const look = inspect(x, order, siteFiles(x, order, site, o), '/s'); await this.ctx.storage.delete(['draft', 'make']);
    return { ...r.full, es: null, made: null, memo: null, status: 'ready', key, at: Date.now(), ms: Date.now() - t0, usd: memo.usd, ...x, order, site, requests, missing, broken: [...broken, ...left, ...look.broken], open: look.open, why: '' };
  }
  words(pages) { return Object.fromEntries(Object.entries(pages).filter(([n]) => n.endsWith('.html') && n !== '404.html' && !n.startsWith('es/')).map(([n, h]) => [n.replace(/\/?index\.html$/, '') || 'home', wordsOf(h).slice(0, 9000)])); }
  // Saves the site as it stands at an address only our browser knows, and opens it there.
  async shoot(r, x, order, site, made, page, device, tests = [], keep = null) {
    const pretend = this.env.DEV === '1' && this.env.SAMPLE_SHOT;
    if (!pretend && (!this.env.BROWSER || this.env.PICTURES !== '1')) return null; const id = token(20); await this.ctx.storage.put('draft', { id, x: { brief: x.brief, spec: x.spec, edit: x.edit, made }, order, site });
    const url = `${r.origin}/draft/${id}/${page === 'Home' ? '' : `${pageSlug(page)}/`}`; if (pretend) { const h = await (await fetch(url)).text(); return h.includes('__ccg') && made.every(p => p.edits.every(e => !e.html || h.includes(e.html.slice(0, 30)))) ? { probe: { tests: tests.map(t => ({ i: t.i, why: '' })), layout: [], errors: [] }, pics: [] } : null; }
    return browse(this.env, { url, device, tests, keep, label: `${page}, ` });
  }
  // The builder (maker.js) for everything that has no ready-made tool. `make` keeps the talk, so a restart carries on where it stopped.
  async make(r, { x, order, site, jobs, wrote, known, said, key, pay, t0, kept = [] }) {
    const ai = getAi(this.env), had = await this.ctx.storage.get('make'), st = had?.key === key ? had.st : { kept }, old = new Set(kept.map(p => p.n)), names = Object.fromEntries(siteBrief(x.brief, order).pages.map(p => [p, p === 'Home' ? 'index.html' : `${pageSlug(p)}/index.html`]));
    const files = (made, o) => siteFiles({ ...x, made, es: null }, order, site, o), draw = made => { const fails = [], f = files(made, { base: '/s', assets: '', fails }); return { files: f, fails, broken: inspect(x, order, f, '/s').broken.filter(b => !was.includes(b)) }; }, was = inspect(x, order, files(kept, { base: '/s', assets: '' }), '/s').broken;
    const phone = order.noPhone ? '' : order.phone || x.brief.phone || '', save = async () => { const v = { key, st }; if (JSON.stringify(v).length < 1_900_000) await this.ctx.storage.put('make', v); };
    const again = async f => { for (let i = 0; ; i++) try { const a = await f(); await pay(a.usd); return a; } catch (e) { if (e?.usd) await pay(e.usd); if (i || !e?.usd) throw e; } };
    try {
      return await makeAll({ jobs: jobs.map(q => ({ n: q.n, asked: q.asked, note: q.note })), st, save, draw, cap: +(this.env.MAKE_CAP_USD || 1.5), ctx: { known, said: `${said} ${phone}`, media: x.brief.media, digits: `${said} ${phone}`.replace(/\D/g, ''), address: order.address, pages: Object.keys(names) },
        prompt: () => makePrompt({ files: files(kept, { base: '@site', assets: '@files' }), names, wrote, jobs: jobs.map(q => ({ n: q.n, asked: q.asked, note: q.note || undefined })), brief: x.brief, spec: x.spec, order }),
        ask: talk => again(() => ai.make(talk)), shoot: (made, page, device, tests, keep) => this.shoot(r, x, order, site, made, page, device, tests, keep),
        look: ({ pieces, files: f, pics }) => again(() => ai.checkChanges({ pics, owner_wrote: wrote, requests: pieces.map(p => ({ n: p.n, asked: jobs.find(q => q.n === p.n).asked })), closest_possible: pieces.filter(p => p.state === 'close').map(p => ({ n: p.n, sentence_to_the_owner: p.tell })), tested: pieces.flatMap(p => p.tests.map(t => ({ n: p.n, ...t }))), after: this.words(f) })),
        later: async () => { if (Date.now() - t0 > 6 * 60_000) { await save(); throw Object.assign(new Error('carry on in a moment'), { pause: true }); } } });
    } catch (e) { if (e?.pause) throw e; console.error('builder', r.slug, e?.name, e?.message); st.kept ||= kept; st.flags ||= []; st.out ||= {}; for (const q of jobs) if (!st.out[q.n] || !st.kept.some(p => p.n === q.n)) st.out[q.n] = { ok: false, why: `The AI stopped before this was done: ${tidy(String(e?.message || e), 160)}` }; return st; }
  }
  scored(requests, jobs, st) { for (const q of jobs) { const o = st.out[q.n] || { ok: false, why: 'We ran out of tries before this was done.' }; Object.assign(requests[q.n], o.ok ? { state: 'done', note: '', built: true } : o.close ? { state: 'other', note: o.tell, built: true } : o.need ? { state: 'unsure', need: true, note: o.tell, tell: o.tell } : { state: 'cannot', note: o.why }); } }
  // One more change on a site that is already built, typed on our order page. Nothing else on the site is touched.
  async startFix(r, what, change = null) {
    what = tidy(what.replace(/[\u0000-\u001f<>]/g, ' '), 1500); if (!what || r.full?.status !== 'ready') return;
    await this.keepShown(r); r.fixes = [...(r.fixes || []), what]; r.full = { ...r.full, status: 'building', fix: what, change: change?.id || 0, fixAt: Date.now(), tries: 0, wait: 0 }; await this.save(r); await this.ctx.storage.setAlarm(Date.now() + 500);
  }
  // First the ready-made tools, as for the changes before the site was built, then the builder for what is left. When a tool would break a piece that was
  // built by hand earlier, the builder gets all of it instead.
  async fixFull(r) {
    const f = r.full, t0 = Date.now(), key = `fix ${f.fixAt}`, ai = getAi(this.env), v = answers(r.brief, orderOf(r), this.answers(r)), wrote = this.wrote(r, v), had = [v.story, v.hours, v.address, v.phone, f.order.phone, f.order.address, ...f.order.hours, f.brief.about, f.brief.business, f.brief.city, f.spec.services.items.map(x => `${x.name} ${x.price || ''}`).join(' ')];
    const memo = f.memo?.key === key ? f.memo : f.memo = { key, usd: 0 }, pay = async u => { memo.usd += u; r.usd += u; if (u) await ledger(this.env).spent(u); }, step = async (k, g) => { if (!memo[k]) { const a = await g(); await pay(a.usd); memo[k] = a.data; await this.save(r); } return memo[k]; };
    const sent = (r.changes || []).find(c => c.id === f.change)?.files || [], more = (r.setup?.files || []).filter(x => sent.includes(x.id) && !f.brief.media.some(m => m.key === x.key)).map(x => ({ key: x.key, type: x.type, name: x.name, section: '', note: 'sent with this change' })), brief = { ...f.brief, media: [...f.brief.media, ...more] };
    const said = [wrote, ...had].join(' \n ').toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' '), known = `${siteKnown(brief, f.order, f.edit, r.site)} | ${knownText({ business: `${wrote} ${had.join(' ')}`, city: '', trade: '', about: '', pages: [], media: [] })}`, kept = (f.made || []).map((p, i) => ({ ...p, n: -1 - i }));
    const o = { base: '/s', assets: '' }, was = { brief, spec: f.spec, edit: f.edit }, lost = [], old = siteFiles({ ...was, made: kept }, f.order, f.site, { ...o, fails: lost }), bad = inspect(was, f.order, old, '/s').broken, c0 = siteContext(was, f.order, f.site, o), pics0 = Object.fromEntries(['hero', 'about', 'end'].map(k => [k, c0.photos[k]?.alt || '']));
    const plan = await step('plan', async () => ai.plan({ fix: f.fix, prompt: planPrompt({ brief, spec: f.spec, tabs: f.edit.tabs, uploads: brief.media.map((m, n) => ({ ...m, n })), order: f.order, was: pics0, asks: f.fix, list: '', social: [], inner: Object.fromEntries(Object.entries(this.words(old)).filter(([n]) => n !== 'home').map(([n, t]) => [n, t.slice(0, 4000)])) }), images: more.length ? await this.aiImages({ media: brief.media }, f.brief.media.length || 0) : [] }));
    const out = carryOut(plan, { brief, spec: f.spec, tabs: f.edit.tabs, known, said }), no = (k, why) => { if (out.did.delete(k)) out.missed.set(k, why); };
    // A plan starts from nothing, so what earlier changes added is put back, and the two things only a new build can do are left out.
    out.spec.extra = [...(f.spec.extra || []).map(({ n, ...x }) => x), ...(out.spec.extra || [])]; out.spec.links = [...(f.spec.links || []), ...(out.spec.links || []).filter(x => !(f.spec.links || []).some(y => samePage(x.url, y.url)))]; if (f.spec.hidden || out.spec.hidden) out.spec.hidden = [...new Set([...(f.spec.hidden || []), ...plan.hide])].filter(x => !plan.order.includes(x));
    no('pages', 'the list of pages only changes with "Build it again"'); plan.page_wishes.forEach((_, i) => no(`page_wishes:${i}`, 'this belongs on an inner page'));
    let order = { ...f.order, phone: out.noPhone ? '' : out.phone || f.order.phone, noPhone: !!out.noPhone || !out.phone && f.order.noPhone, hours: out.hours || f.order.hours, address: out.address || f.order.address }, x = { brief: out.brief, spec: out.spec, edit: { ...f.edit, photos: { ...f.edit.photos, ...out.photos } } }, site = plan.services.length ? normalizeSite(structuredClone(f.site), siteBrief(out.brief, order), order, homeOf(x)) : f.site, pages, mine = [];
    if (out.did.size) { const fails = []; pages = siteFiles({ ...x, made: kept }, order, site, { ...o, fails }); if (fails.length > lost.length || inspect(x, order, pages, '/s').broken.some(b => !bad.includes(b))) out.did.clear(); else prove(plan, out, pages); }
    if (!out.did.size) { x = was; order = f.order; site = f.site; }
    if (out.did.size) {
      const left = [], chk = await step('check', async () => { const pics = []; for (const d of ['phone', 'computer']) { const s = await this.shoot(r, x, order, site, kept, 'Home', d); if (!s) break; pics.push(...s.pics); left.push(...(s.probe?.layout || []).map(l => `On the ${d}: ${l.why}`)); } const c = siteContext(x, order, site, o), set = (s, or, ph) => ({ ...settingsOf(s, or), photos: ph });
        const a = await ai.checkChanges({ pics, owner_wrote: f.fix, requests: plan.requests.map((q, n) => ({ n, asked: q.asked })), before: { ...this.words(old), settings: set(f.spec, f.order, pics0) }, after: { ...this.words(pages), settings: { ...set(out.spec, order, Object.fromEntries(['hero', 'about', 'end'].map(k => [k, c.photos[k]?.alt || '']))), ...(out.spanish || f.es ? { spanish_pages: order.pages.length + 1 } : {}) } } }); a.data.left = left; return a; });
      mine = score(plan, out, chk.results); mine.push(...chk.missing.slice(0, 6).map(t => ({ asked: tidy(t, 300), state: 'custom', note: '' })), ...[...chk.broken, ...(chk.left || [])].slice(0, 6).map(t => ({ asked: tidy(t, 300), state: 'custom', note: 'Something went wrong here while this change was made. Put it right, or answer fine when the page is already as they asked.', slip: true })));
    }
    if (!mine.length) mine = !out.did.size && plan.requests.length && plan.requests.every(q => q.answer === 'already') ? score(plan, out) : [{ asked: f.fix, state: 'custom', note: plan.requests.map(q => q.note).filter(Boolean).join(' ').slice(0, 600) }];
    const jobs = mine.map((q, n) => ({ ...q, n })).filter(q => q.state !== 'done' && !q.need && !/Build it again/.test(q.note)), st = jobs.length ? await this.make(r, { x, order, site, jobs, wrote, known, said, key, kept, t0, pay }) : { kept, flags: [] }; if (jobs.length) this.scored(mine, jobs, st); x.made = st.kept;
    const broken = [...f.broken, ...st.flags.map(t => `Look at this: ${tidy(t, 240)}`), ...mine.filter(q => q.slip && !['done', 'other'].includes(q.state)).map(q => `Look at this: ${q.asked}`)]; mine = mine.filter(q => !q.slip);
    let es = f.es || (out.did.has('spanish') ? {} : null); if (es) { const list = phrases(siteFiles({ ...x, es: {} }, order, site, o), [x.brief.business]).filter(k => !(k in es)); if (list.length) { const w = await step('spanish', async () => { const t = await translate(q => ai.spanish(q), list, x.brief.business); return { usd: t.usd, data: t }; }); es = { ...es, ...w.words }; if (w.left.length) broken.push(`Still in English on the Spanish pages: ${w.left.slice(0, 6).join(' / ')}`); } }
    await this.ctx.storage.delete(['draft', 'make']); return { ...f, ...x, order, site, es, requests: [...f.requests, ...mine.map(q => f.change ? { ...q, change: f.change } : q)], fix: '', change: 0, memo: null, status: 'ready', at: Date.now(), usd: (f.usd || 0) + memo.usd, broken };
  }
  // Once, right after paying: changes they typed that wait for something only they have become questions on the form. Without an answer from the AI the form is just the usual one.
  async askNeeds(r) {
    if (!aiOn(this.env)) return;
    if (r.needs || !r.asks?.length || !r.paid?.cart.lines.some(l => l.key === 'web')) return; r.needs = [];
    try { const a = await getAi(this.env).needs({ asks: r.asks.map(x => x.text).join('\n'), trade: r.brief.trade, about: r.brief.about }); r.usd += a.usd; if (a.usd) await ledger(this.env).spent(a.usd); let story = false;
      for (const x of a.data.needs.slice(0, 3)) this.addNeed(r, x.about, x.question, x.kind === 'their_story' && !story && (story = true)); } catch (e) { console.error('needs', r.slug, e?.name, e?.message); }
    await this.save(r);
  }
  addNeed(r, about, question, story) { const q = tidy(question, 160); if (q.length < 8 || /password|log ?in|card number|bank|social security/i.test(q)) return; r.needN = (r.needN || 0) + 1; r.needs.push({ key: `need_${r.needN}`, q, about: tidy(about, 120), ...(story ? { instead: 'story' } : {}) }); }
  // After a build: questions they answered stay, the rest are replaced by what this build is still missing.
  nextNeeds(r) { const v = r.setup?.v || {}; r.needs = (r.needs || []).filter(q => (v[q.instead || q.key] || '').trim()); for (const q of r.full.requests || []) if (q.need && !/they paid for/.test(q.note)) { const t = q.tell || q.note; if (!r.needs.some(x => x.q === tidy(t, 160))) this.addNeed(r, q.asked, t, !v.story?.trim() && /\b(story|history)\b/i.test(`${q.asked} ${t}`) && !r.needs.some(x => x.instead)); } }
  // Everything they want changed, with the answers to our questions beside the change they belong to.
  wrote(r, v) { return [v.notes, ...(r.needs || []).filter(q => q.instead !== 'story' && v[q.key]?.trim()).map(q => `Answer to "${q.about}": ${v[q.key].trim()}`), ...(r.fixes || [])].filter(Boolean).join('\n'); }
  // Two emails after a payment, each sent once. One that fails is tried again by the alarm, after 1, 5, 25 minutes and then every 2 hours, until it goes out.
  // x: something they added later.
  async tellPaid(r, x) {
    if (!x) await this.askNeeds(r);
    const { odd, cart, test } = x || r.paid, sent = x ? x.mail ??= { tries: 0 } : r.paidMail ??= { tries: 0 }; if (x && sent.customer && sent.us) return; await this.keepFiles(r); if (sent.customer && sent.us) return;
    const once = async (k, f) => { if (sent[k]) return; try { if (this.env.DEV === '1' && sent.tries < +(this.env.MAIL_FAILS || 0)) throw new Error('pretend failure'); await f(); sent[k] = Date.now(); } catch (e) { console.error('email', r.slug, k, e?.message); } await this.save(r); };
    await once('us', () => mailSale(this.env, r, cart, { odd, test, x }));
    await once('customer', () => mailPaid(this.env, r, cart, x));
    if (sent.tries >= 4 && !sent.customer) await once('warned', () => mailOwner(this.env, `Email problem: ${r.brief.business}`, [`They paid, but our email to ${r.brief.email} does not go through. Reach them another way.`, ...this.bought(r, cart)]));
    sent.next = sent.customer && sent.us ? 0 : Date.now() + Math.min(120, 5 ** sent.tries++) * (this.env.DEV === '1' ? 1000 : 60_000); await this.save(r); await this.ctx.storage.setAlarm(this.next(r));
  }
  // The short form after paying: answers save by themselves and show on our order page, files go to the customer's own folder. No email: a purchase is one email.
  async setup(request, r, path) {
    const c = orderOf(r), base = this.base(r), s = r.setup ??= { v: {}, files: [] }, u = new URL(request.url);
    if (path === '/setup/file' && request.method === 'PUT') {
      const kind = u.searchParams.get('kind') || '', type = (request.headers.get('content-type') || '').toLowerCase(), len = +request.headers.get('content-length') || 0, name = String(u.searchParams.get('name') || 'file').replace(/[^\w.\- ]/g, '').trim().slice(-80) || 'file';
      if (!this.env.MEDIA || !(kind === 'change' ? r.full?.sent || r.paid?.cart.run : canUpload(r.brief, c, kind))) return json({ ok: false }, 400); if (!len || len > 95e6) return json({ ok: false, error: 'size' }, 413);
      if (!/^image\/(jpeg|png|webp|gif|heic|heif|svg\+xml)$/.test(type) && !(kind === 'photo' && /^video\/(mp4|quicktime)$/.test(type)) && !(kind === 'change' && /^video\/(mp4|quicktime)$/.test(type))) return json({ ok: false, error: 'type' }, 415);
      if (FILE_KINDS[kind] > 1 && (kind === 'change' ? this.loose(r) : s.files.filter(f => f.kind === kind)).length >= FILE_KINDS[kind]) return json({ ok: false, error: 'many' }, 429);
      const id = token(8), key = `customers/${r.slug}/${id}-${name}`; await this.env.MEDIA.put(key, request.body, { httpMetadata: { contentType: type } });
      const old = FILE_KINDS[kind] === 1 ? s.files.filter(f => f.kind === kind) : []; s.files = [...s.files.filter(f => !old.includes(f)), { id, key, type, name, kind }]; await this.save(r); // a second logo replaces the first
      if (old.length) await this.env.MEDIA.delete(old.map(f => f.key)); return json({ ok: true, html: fileList(base, kind === 'change' ? this.loose(r) : s.files, kind) });
    }
    const raw = await request.text(); if (raw.length > 20_000) return json({ ok: false }, 413); let d; try { d = JSON.parse(raw); } catch { return json({ ok: false }, 400); }
    if (path === '/setup/remove') { const f = s.files.find(x => x.id === d?.id); if (!f || f.kind === 'change' && !this.loose(r).includes(f)) return json({ ok: false }, 404); s.files = s.files.filter(x => x !== f); await this.save(r); await this.env.MEDIA?.delete(f.key); return json({ ok: true, html: fileList(base, f.kind === 'change' ? this.loose(r) : s.files, f.kind) }); }
    if (path !== '/setup') return json({ ok: false }, 404);
    s.v = { ...s.v, ...cleanAnswers(r.brief, c, d, this.answers(r)) }; s.at = Date.now();
    const late = asking(r); if (d.done === true) { for (const x of r.extras || []) x.sent ||= Date.now(); if (!late.length) { s.sent ||= Date.now(); await this.resume(r); } } // what we waited for is here, so the 7 days run again
    await this.save(r); if (s.sent) await (aiOn(this.env) ? this.startFull(r) : this.handWork(r, d.done === true)); const due = !onHold(r) && doneBy(r); return json({ ok: true, opens: opens(s.v), ...(due ? { due: `, by ${new Date(due).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' })}` } : {}) });
  }
  // What they sent with the first form sits in a folder that empties itself after 30 days. Once they pay, it moves to the one that never does.
  async keepFiles(r) {
    if (r.kept || !this.env.MEDIA) return;
    const move = async key => { if (!key?.startsWith('leads/')) return key; const to = `customers/${r.slug}/${key.split('/').pop()}`, o = await this.env.MEDIA.get(key); if (!o) return key; await this.env.MEDIA.put(to, o.body, { httpMetadata: o.httpMetadata }); return to; };
    try { r.brief.logoKey = await move(r.brief.logoKey); for (const m of r.brief.media) m.key = await move(m.key); r.kept = Date.now(); await this.save(r); } catch (e) { console.error('files', r.slug, e?.message); }
  }
  async media(r, id, w, request, brief = r.full?.brief) {
    const key = id === 'logo' ? brief?.logoKey || r.brief.logoKey : id.startsWith('up-') ? r.setup?.files?.find(f => f.id === id.slice(3))?.key : (brief || r.brief).media[+id]?.key; if (!key || !this.env.MEDIA) return json({ ok: false }, 404);
    const h = { 'cache-control': 'public, max-age=604800', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" };
    const range = w ? null : request.headers.get('range'), o = await this.env.MEDIA.get(key, range ? { range: request.headers } : {}); if (!o) return json({ ok: false }, 404);
    if (w && this.env.IMAGES && !/svg/.test(o.httpMetadata?.contentType || '')) try { const x = (await this.env.IMAGES.input(o.body).transform({ width: Math.min(w, 2000), fit: 'scale-down' }).output({ format: 'image/webp', quality: 82 })).response(); return new Response(x.body, { headers: { ...h, 'content-type': 'image/webp' } }); } catch (e) { console.error('image', e?.message); return this.media(r, id, 0, new Request('https://a'), brief); }
    const off = o.range?.offset ?? 0, len = o.range?.length ?? o.size;
    return new Response(o.body, { status: range ? 206 : 200, headers: { ...h, 'content-type': o.httpMetadata?.contentType || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': String(range ? len : o.size), ...(range ? { 'content-range': `bytes ${off}-${off + len - 1}/${o.size}` } : {}) } });
  }
}
