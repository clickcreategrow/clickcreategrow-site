// The changes a customer asked for after paying: what gets carried out, what is refused, and that nothing is called done when it isn't.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeBrief } from '../src/brief.js';
import { normalize } from '../src/spec.js';
import { chooseLook } from '../src/looks.js';
import { answers, setupPage } from '../src/setup.js';
import { PHOTOS, dullTop } from '../src/stock-photos.js';
import { placePhotos } from '../src/render.js';
import { problems } from '../src/check.js';
import { carryOut, score, planPrompt, wordsOf, prove } from '../src/changes.js';
import { phrases, toSpanish, translate, goodLine } from '../src/spanish.js';
import { vet } from '../src/maker.js';
import { embedOf } from '../src/parts.js';
import { liveMessage } from '../src/email.js';
import { cleanOrder, siteBrief, siteKnown, normalizeSite, homeOf, siteFiles, inspect } from '../src/site.js';

const J = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const none = { requests: [], words: [], services: [], colors: { change: false, brand: '', second: '', page: 'same' }, letters: '', layout: [], top_form: 'same', list_first: false, spanish: false, corners: 'same', order: [], hide: [], photos: [], only_their_photos: false, sections: [], embeds: [], forms: [], links: [], phone: '', hours: [], address: '', pages: [], page_wishes: [] };
export function setup(n, asks) {
  const l = J(`./samples/${n}.json`), brief = makeBrief({ ...l, link: '' }); brief.look = chooseLook(brief, [], n); const spec = normalize(l.sample, brief), order = cleanOrder({ notes: asks, phone: brief.phone }, brief, spec);
  return { brief, spec, known: siteKnown(brief, order), said: asks.toLowerCase(), order };
}
const run = (s, plan) => carryOut({ ...none, ...plan }, { brief: s.brief, spec: s.spec, tabs: undefined, known: s.known, said: s.said });
export function build(s, out, asks) {
  const order = cleanOrder({ notes: asks, phone: out.phone || s.brief.phone, wishes: out.wishes, noPhone: out.noPhone }, out.brief, out.spec, out.tabs), r = { brief: out.brief, spec: out.spec, edit: { tabs: out.tabs, photos: out.photos } }, sb = siteBrief(out.brief, order), site = normalizeSite({}, sb, order, homeOf(r)), files = siteFiles(r, order, site, { base: '/s', assets: '' });
  return { files, look: inspect(r, order, files, '/s'), order };
}
const EASY = 'Change our headline to "Your drains, done right." New number is (786) 555-0142. Make it dark green. Add our Instagram instagram.com/marlinplumbing';
test('easy changes land on the finished site, in their own words', () => {
  const s = setup('plumber', EASY), out = run(s, { words: [{ path: 'headline', text: 'Your drains, done right.' }], phone: '(786) 555-0142', colors: { change: true, brand: '#14532d', second: '#c8a14a', page: 'same' }, links: [{ label: 'Instagram', url: 'instagram.com/marlinplumbing' }] });
  assert.deepEqual([...out.missed], []); const { files, look } = build(s, out, EASY), home = files['index.html'];
  assert.match(home.replace(/<[^>]+>/g, ''), /Your drains, done right/); assert.match(home, /tel:\+?1?7865550142/); assert.ok(!home.includes(s.brief.phone)); assert.match(home, /href="https:\/\/instagram\.com\/marlinplumbing"/); assert.equal(out.spec.look.brand, '#14532d'); assert.deepEqual(look.broken, []);
});
const HARD = 'Drain cleaning is $149 now and take off everything else except water heaters. Add emergency repair, from $95. Put a section right under the top: Veterans get 10% off every job. Take out the map. I want the photos to slide by. Pages should be Services, Our work, Get a quote. Add online booking with payments.';
test('hard changes land too: a new list with prices, a new section, other pages, other layouts', () => {
  const s = setup('plumber', HARD), out = run(s, { services: [{ from: 0, name: 'Drain cleaning', text: s.spec.services.items[0].text, points: [], price: '$149', photo: '' }, { from: -1, name: 'Water heaters', text: '', points: [], price: '', photo: '' }, { from: -1, name: 'Emergency repair', text: 'Call when it can not wait.', points: [], price: 'From $95', photo: '' }],
    sections: [{ title: 'Veterans get 10% off', text: 'Veterans get 10% off every job.', items: [], after: 'hero' }], hide: ['area'], layout: [{ part: 'services', version: 'rail' }], pages: ['Services', 'Our work', 'Get a quote'] });
  assert.deepEqual([...out.missed], []); const { files, look } = build(s, out, HARD), home = files['index.html'], list = files['services/index.html'];
  assert.match(home, /\$149/); assert.match(list, /\$149/); assert.match(home, /From \$95/); assert.ok(home.indexOf('Veterans get 10% off') < home.indexOf('id="p-services"')); assert.ok(!/id="p-area"/.test(home)); assert.ok(files['get-a-quote/index.html'].includes('<form')); assert.deepEqual(look.broken, []);
});
test('what was not asked for or not given is refused and goes on our list', () => {
  const s = setup('plumber', HARD), out = run(s, { words: [{ path: 'headline', text: 'The #1 plumber in Miami, rated 5 stars' }, { path: 'nope.x', text: 'x' }], services: [{ from: 0, name: 'Drain cleaning', text: '', points: [], price: '$99', photo: '' }], links: [{ label: 'Facebook', url: 'facebook.com/made-up' }, { label: 'x', url: 'javascript:alert(1)' }], phone: '(305) 111-2222', only_their_photos: true, photos: [{ spot: 'hero', photo: 'own:9' }], layout: [{ part: 'hero', version: 'zigzag' }], sections: [{ title: 'Deal', text: 'Only $5 today', items: [], after: 'hero' }] });
  for (const k of ['words:headline', 'words:nope.x', 'services', 'links:0', 'links:1', 'phone', 'only_their_photos', 'photos:hero', 'layout:hero', 'sections:0']) assert.ok(out.missed.has(k), k);
  assert.equal(out.did.size, 0); assert.ok(!JSON.stringify(out.spec).includes('javascript:'));
});
test('a request is done only when it landed and the second look agrees', () => {
  const q = (answer, steps, note = '') => ({ asked: 'x', answer, steps, note }), plan = { requests: [q('done', ['colors']), q('done', []), q('done', ['phone']), q('done', ['colors', 'phone']), q('custom', [], 'Needs a booking system.'), q('done', ['colors']), q('done', ['colors']), q('done', ['made-up'])] }, done = { did: new Set(['colors']), missed: new Map([['phone', 'they never gave that number']]) };
  const v = plan.requests.map((_, n) => ({ n, met: n === 5 ? 'no' : 'yes', why: n === 5 ? 'Still blue.' : '' })).filter(x => x.n !== 6);
  assert.deepEqual(score(plan, done, v).map(x => x.state), ['done', 'unsure', 'cannot', 'partly', 'custom', 'cannot', 'unsure', 'cannot']);
  assert.ok(score(plan, done, v).every(x => x.state === 'done' || x.note));
});
test('the plan request holds what they wrote and the page they saw', () => {
  const s = setup('plumber', EASY), p = JSON.parse(planPrompt({ brief: s.brief, spec: s.spec, tabs: undefined, uploads: [], order: s.order, was: {}, asks: EASY, list: '' }));
  assert.equal(p.wants_changed, EASY); assert.equal(p.words_now.headline, s.spec.headline); assert.equal(p.pages_paid, 3); assert.ok(p.services_now.length);
});
test('hours and a street address they typed are used everywhere, made-up ones are not', () => {
  const asks = 'We open Mon to Sat 7 AM to 4 PM. We are at 120 Palm Ave, Hialeah.', s = setup('plumber', asks), ok = run(s, { hours: ['Mon to Sat 7 AM to 4 PM'], address: '120 Palm Ave, Hialeah' }), no = run(s, { hours: ['Sun 9 AM to 1 PM'], address: '55 Main St' });
  assert.deepEqual([ok.hours, ok.address], [['Mon to Sat 7 AM to 4 PM'], '120 Palm Ave, Hialeah']); assert.ok(no.missed.has('hours') && no.missed.has('address') && !no.hours);
});
test('a page that waits for their photos gets a stand-in, so they always get the pages they paid for', () => {
  const s = setup('plumber', ''), tabs = ['Services', 'Our work', 'Contact'].map(name => ({ name })), o = cleanOrder({}, s.brief, s.spec, tabs); assert.deepEqual(o.pages, ['Services', 'About', 'Contact']); assert.match(o.left[0], /3 of their own photos.*About/);
});
test('the form after paying starts from the newest phone number they typed', () => {
  const s = setup('plumber', ''), web = { lines: [{ key: 'web' }] }; assert.equal(answers(s.brief, web, { asked: 'new phone is (305) 555-0177 please' }).phone, '(305) 555-0177'); assert.equal(answers(s.brief, web, {}).phone, s.brief.phone);
  const h = setupPage({ base: '', brief: s.brief, cart: { ...web, monthly: 200 }, setup: { pages: ['Home', 'Our work'] } }).html; assert.match(h, /needs at least 3/);
});
test('the list goes above its photos, and the photos can be swiped by hand', () => {
  const s = setup('bakery', ''), out = run(s, { list_first: true, layout: [{ part: 'gallery', version: 'swipe' }] }); assert.deepEqual([...out.missed], []); const { files } = build(s, out, ''), home = files['index.html'], part = home.slice(home.indexOf('id="p-services"')).split('</section>')[0];
  assert.ok(part.indexOf('<dl>') > 0 && part.indexOf('<dl>') < part.indexOf('f-plates')); assert.match(home, /class="f-gal g-swipe/); assert.match(home, /data-rail="1"/);
});
test('a price list added to the home page is on the full list too, and no page talks about what is missing', () => {
  const s = setup('bakery', 'Catering: small tray $45'), out = run(s, { sections: [{ title: 'Catering', text: '', items: [{ name: 'Small tray', text: '', price: '$45' }], after: 'services' }] }); assert.deepEqual([...out.missed], []); const { files } = build(s, out, 'small tray $45'); assert.match(files['menu/index.html'], /Catering[^]*Small tray[^]*\$45/);
  for (const x of ['Her story deserves to be told properly.', 'This page is the place for it. Until then, come by.', 'Photos coming soon']) assert.ok(problems(x, '').length, x); assert.ok(!/ensp/.test(wordsOf(files['index.html'])));
});
test('their own page says which changes are in and which are not, without our notes', () => {
  const s = setup('plumber', ''), h = setupPage({ base: '', brief: s.brief, cart: { monthly: 200, lines: [{ key: 'web' }] }, setup: { sent: 1 }, full: { status: 'ready', requests: [{ asked: 'new color', state: 'done', note: '' }, { asked: 'Spanish version', state: 'cannot', note: 'SECRET NOTE' }] } }).html;
  assert.match(h, /Changes we made<[^]*new color[^]*Still open[^]*Spanish version/); assert.ok(!/SECRET/.test(h));
});
test('a step that is not really on the finished page is taken back', () => {
  const s = setup('bakery', 'call 305-555-0199'), plan = { ...none, list_first: true, phone: '305-555-0199', requests: [{ asked: 'new number', answer: 'done', steps: ['phone'], note: '' }, { asked: 'menu first', answer: 'done', steps: ['list_first'], note: '' }] }, out = run(s, plan), { files } = build(s, out, 'call 305-555-0199');
  prove(plan, out, files); assert.deepEqual([...out.missed], []); const h = files['index.html'].replaceAll('555', '000'), i = h.indexOf('id="p-services"'); files['index.html'] = h.slice(0, i) + 'id="p-services"><img src="x">' + h.slice(i + 16); for (const k in files) files[k] = files[k].replaceAll('555', '000');
  prove(plan, out, files); assert.deepEqual(score(plan, out, [{ n: 0, met: 'yes' }, { n: 1, met: 'yes' }]).map(q => q.state), ['cannot', 'cannot']);
});
test('the Spanish version: every page, same numbers, a switch both ways, and no English left behind', async () => {
  for (const n of ['bakery', 'plumber']) {
    const s = setup(n, 'in Spanish too'), out = run(s, { spanish: true }), order = { ...cleanOrder({ notes: '', phone: s.brief.phone, hours: 'Mon to Fri 9 to 6', domain: 'x.com' }, out.brief, out.spec, out.tabs) }, r = { brief: out.brief, spec: out.spec, edit: { tabs: out.tabs } }, site = normalizeSite({}, siteBrief(out.brief, order), order, homeOf(r)), o = { base: '/s', assets: '' };
    const list = phrases(siteFiles({ ...r, es: {} }, order, site, o), [s.brief.business]), t = await translate(async q => ({ usd: 0.1, data: { lines: q.lines.map(l => ({ n: l.n, es: l.n === 2 && !q.again ? `${l.en} 99` : `«${l.en}»` })) } }), list, 'x'); assert.deepEqual(t.left, []); assert.equal(t.usd, 0.2);
    const files = siteFiles({ ...r, es: t.words }, order, site, o), en = Object.keys(files).filter(f => /html$/.test(f) && f !== '404.html' && !f.startsWith('es/')); for (const f of en) {
      const a = files[f], b = files[`es/${f}`]; assert.match(b, /<html lang="es">/); assert.match(a, /data-lang lang="es">Español/); assert.match(b, /data-lang lang="en">English/); const bare = wordsOf(b).split('\n').flatMap(l => l.split(/(?=«)|(?<=»)/)).map(x => x.trim()).filter(x => /\p{L}{3}/u.test(x) && !/^«|»$|^English$|\[photo|\]$/.test(x) && !x.includes(s.brief.business)); assert.deepEqual(bare, [], `${n} ${f}`);
      assert.ok(!/<a (?![^>]*data-lang)[^>]*href="\/s\/(?!es\/)/.test(b), 'links stay in Spanish'); assert.equal((a.match(/tel:\d+/g) || []).join(), (b.match(/tel:\d+/g) || []).join()); assert.equal(a.match(/<style[^]*?<\/style>/)[0], b.match(/<style[^]*?<\/style>/)[0]); }
    assert.deepEqual(inspect(r, order, files, '/s').broken, []); assert.match(files['sitemap.xml'], /x\.com\/es\//);
  }
  assert.ok(!goodLine('Call 305-555-0142', 'Llame al 305-555-0143')); assert.ok(!goodLine('From $95', 'Desde')); assert.ok(goodLine('From $95', 'Desde $95'));
});
test('the ready email says what is done and what is still open, never our notes', () => {
  const s = setup('plumber', ''), m = liveMessage({}, { brief: s.brief, origin: 'https://x', key: 'KK', full: { status: 'ready', order: { left: ['Our work: needs at least 3 of their own photos first. A page called About is there until they send them.', 'Blog: over the 4 pages they have.'] }, requests: [{ asked: 'the story of my mom', state: 'unsure', need: true, note: '' }, { asked: 'new color', state: 'done', note: '' }, { asked: 'live chat', state: 'cannot', note: 'SECRET' }] } }, 'https://x/site/', false);
  for (const t of [m.html, m.text]) { assert.match(t, /Changes we made[^]*new color[^]*We need this from you[^]*Our work page: at least 3 photos[^]*the story of my mom[^]*setup\?k=KK[^]*Still open[^]*live chat/); assert.ok(!/SECRET|website is finished|Blog/.test(t)); } assert.ok(!/Still open/.test(liveMessage({}, { brief: s.brief, origin: 'https://x' }, 'https://x/', false).html));
});
test('the first photo shows the trade, and the photo row does not show the same thing twice', () => {
  const l = J('./samples/plumber.json'), top = (tops, used = []) => { const b = makeBrief({ ...l, link: '' }); b.look = chooseLook(b, [], 'x'); b.usedTops = used; return normalize({ ...l.sample, tops }, b).look.top; };
  assert.equal(top(['plumb-6', 'plumb-21', 'plumb-13']), 'plumb-21'); for (const t of [['plumb-6'], ['plumb-13', 'plumb-1'], []]) assert.ok(!dullTop(top(t), 'Plumbing'), t.join()); assert.ok(!dullTop(top(['plumb-21'], ['plumb-21']), 'Plumbing')); assert.ok(!dullTop('build-9', 'Kitchen remodeling'));
  const s = setup('kitchen', ''), g = placePhotos(s.brief, s.spec).gallery.map(p => p.name); assert.equal(new Set(g).size, g.length); assert.ok(g.slice(0, 2).filter(n => /burger/i.test(PHOTOS[n][0])).length < 2, g.join());
});

test('their own video, booking page, post, and the forms to book and to order', () => {
  const asks = 'Show our video https://www.youtube.com/watch?v=aqz-KE-bpKQ and our booking page calendly.com/dulcemiga/cake-tasting. Order through toasttab.com/local/order/dulce-miga. I want people to order on the site.', s = setup('bakery', asks), e = (what, ...items) => ({ title: 'Have a look', text: '', after: 'about', items, what });
  const out = run(s, { embeds: [e('video', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'), e('booking', 'calendly.com/dulcemiga/cake-tasting'), e('order', 'toasttab.com/local/order/dulce-miga'), e('video', 'https://youtu.be/madeUpVideo')], forms: [{ kind: 'order', title: 'Order ahead', text: 'We confirm your order with you.', after: 'services' }] });
  assert.deepEqual([...out.missed.keys()], ['embeds:3']); const { files, look } = build(s, out, asks), h = files['index.html'], plan = { ...none, requests: [] }; prove(plan, out, files); assert.deepEqual([...out.missed.keys()], ['embeds:3']); assert.deepEqual(look.broken, []);
  assert.match(h, /youtube-nocookie\.com\/embed\/aqz-KE-bpKQ"/); assert.match(h, /src="https:\/\/calendly\.com\/dulcemiga\/cake-tasting"/); assert.match(h, /href="https:\/\/toasttab\.com\/local\/order\/dulce-miga"[^>]*>Order online/); assert.equal((h.match(/data-item="/g) || []).length, out.spec.services.items.length); assert.match(h, /name="company"/);
  for (const u of ['https://evil.example/embed/x', 'https://youtube.com/redirect?q=x', 'https://calendly.com/a/b/c?x="']) assert.equal(embedOf(u), null);
});
test('a piece built by the AI is read before it goes near the site', () => {
  const ctx = { known: 'dulce miga call 305 555 0142', said: 'instagram.com/dulceymiga 120 palm ave', media: [{ type: 'image/png' }], digits: '3055550142', address: '120 Palm Ave, Hialeah', pages: ['Home', 'Menu'] }, ok = { n: 0, state: 'made', tell: '', css: '', js: '', tests: [{}], look_at: [], edits: [] }, html = (h, o = {}) => vet({ ...ok, edits: [{ page: 'Home', how: 'after', at: 'p-hero', html: h }], ...o }, ctx);
  for (const h of ['<section id="m-a"><h2>Come in</h2><a href="tel:+13055550142">Call</a><a href="https://instagram.com/dulceymiga">Instagram</a><a href="@site/menu/#cakes">Menu</a><img src="@files/media/0" alt="Us"></section>', '<p><a href="https://www.google.com/maps/search/?api=1&amp;query=120+Palm+Ave%2C+Hialeah">Map</a></p>', '<form class="ask" data-ask><label>Name<input name="name"></label><label>Phone<input name="phone"></label><button>Send</button></form>']) assert.deepEqual(html(h), [], h);
  for (const h of ['<script>x</script>', '<p onclick="x()">a</p>', '<a href="javascript:x">a</a>', '<a href="https://evil.example/x">a</a>', '<a href="mailto:a@b.co">a</a>', '<a href="tel:+17865550000">a</a>', '<img src="https://x.co/a.png" alt="a">', '<img src="@files/media/3" alt="a">', '<iframe src="https://evil.example"></iframe>', '<p>Rated 5 stars</p>', '<div><p>a</div>', '<form data-ask><input name="name"></form>', '<p id="p-hero">a</p>', '<p>One \u2014 two</p>']) assert.ok(html(h).length, h);
  for (const js of ['fetch("/change")', 'window["ev"+"al"]("x")', 'top.location="x"', 'document.cookie', 'e.innerHTML="<b>"', 'location.href="x"', 'e.textContent="This is a whole new sentence"']) assert.ok(html('<p>a</p>', { js }).length, js);
  assert.deepEqual(html('<p>a</p>', { js: "var e=document.querySelector('.m-a .m-b');if(!e)return;e.style.top=e.getBoundingClientRect().top+'px';e.parentNode.classList.toggle('m-on')", css: '.m-a::before{content:""}@media(min-width:900px){.m-a{top:0}}' }), []);
  for (const css of ['@import "x";', '.m-a{background:url(https://x.co/a)}', '.m-a{color:red', '</style>']) assert.ok(html('<p>a</p>', { css }).length, css);
});
