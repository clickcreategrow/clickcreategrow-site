import { FILM, VOICES } from '../src/film.js';
import { cartOf, ITEMS } from '../src/prices.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { makeBrief, slugify, validLead } from '../src/brief.js';
import { problems, knownText, tidy } from '../src/check.js';
import { normalize, audit, finishedKeys, safeSpec, useSafe, sweep, extraPages, schemaFor, systemFor, DESIGN_IDS, headings } from '../src/spec.js';
import { palette, contrast, colorsFromText, logoInfo, svgInfo, toOklch } from '../src/color.js';
import { FONTS } from '../src/fonts.js';
import { GUIDES } from '../src/guides.js';
import { chooseLook, useLogo, sameLook } from '../src/looks.js';
import { context, renderPage, esc, placePhotos } from '../src/render.js';
import { TRADE_LIST } from '../src/trade-list.js';
import { sitePages, changePages, TRADES, walkIn } from '../src/trades.js';
import { ownerBox, money, pageList } from '../src/pages.js';
import { siteUrl } from '../src/reader.js';
import { nearby } from '../src/near.js';

const samples = readdirSync(new URL('./samples/', import.meta.url)).map(f => JSON.parse(readFileSync(new URL('./samples/' + f, import.meta.url))));
// One look in a given design, and a spec flattened to its first look (what placePhotos gets).
const only = (s, design, font) => ({ ...s, look: { ...s.look, show: 0, order: undefined, kits: undefined, type: undefined, shape: undefined, hero: 'split', design, font: font || Object.keys(FONTS[design])[0] } }), one = s => ({ ...s, ...s.look });
// The new page format with a given first screen, turning through the versions of the other parts.
const fresh = (s, hero, i = 0) => ({ ...s, look: { ...s.look, show: 1, film: 1, voice: VOICES[i % 3], hero: i % 2 ? 'form' : '', order: undefined, kits: Object.fromEntries(Object.entries(FILM).map(([k, a]) => [k, k === 'hero' ? hero : a[i % a.length]])) } }), OLD = DESIGN_IDS.map(d => [d, s => only(s, d)]), NEW = FILM.hero.flatMap(h => [0, 1, 2].map(i => [`${h} ${i}`, s => fresh(s, h, i)]));
test('made-up claims are caught', () => {
  for (const s of ['Licensed and insured plumbers', 'Serving Miami since 1998', 'Over 20 years of experience', 'Free estimates', 'Family-owned shop', 'Same-day service', 'Award-winning team', 'Open 24/7', 'Satisfaction guaranteed', 'Our customers love us', 'Trusted by hundreds', 'Haircuts from $25', 'Wood-fired pizza', 'We have three locations', 'Homemade pasta'])
    assert.ok(problems(s, 'joe plumbing miami').length, s);
});
test('claims the owner made are allowed', () => assert.deepEqual(problems('Family-owned since 1998, licensed and insured', knownText({ business: 'Joe', city: '', trade: 'Plumbing', about: 'We are family owned since 1998. Licensed and insured.', pages: [], media: [] })), []));
test('sample copy passes the checks', () => { for (const l of samples) { const b = makeBrief(l), s = normalize(l.sample, b); assert.deepEqual(audit(s, knownText(b)), [], l.business); } });
test('safe wording passes the checks for every trade', () => { for (const trade of Object.keys(TRADES)) { const b = makeBrief({ ...samples[0], trade, tradeOther: '', about: '', pages: ['Home', 'How it works', 'FAQ'] }, { full: true }); assert.deepEqual(audit(safeSpec(b), knownText(b)), [], trade); } });
test('text is readable in every color set', () => {
  const seeds = ['#ffffff', '#000000', '#ffff00', '#00ff00', '#0000ff', '#ff0000', '#808080', '#f7e7ce', '#1b1b1d', '#ff69b4', '#00ffff', ...Object.values(GUIDES).flatMap(g => g.p.map(p => p[0]))];
  for (const brand of seeds) for (const second of ['#ffffff', '#f2b61b', brand, '#111111']) for (const [dark, paper] of [[true, false], [false, false], [false, true]]) { const p = palette({ brand, second, dark, paper });
    for (const [a, b] of [['ink', 'bg'], ['ink', 'soft'], ['muted', 'bg'], ['muted', 'soft'], ['onAccent', 'accent'], ['onPop', 'pop'], ['onDeep', 'deep'], ['link', 'soft'], ['link', 'bg'], ['deepLink', 'deep'], ['deepPop', 'deep'], ['spark', 'soft'], ['onBlock', 'block']]) assert.ok(contrast(p[a], p[b]) >= 4.5, `${a}/${b} ${contrast(p[a], p[b]).toFixed(2)} for ${brand} ${second} ${dark} ${paper}`); }
});
test('partly written JSON only yields finished keys', () => {
  const s = JSON.stringify(samples[0].sample);
  for (let i = 1; i <= s.length; i++) for (const [k, v] of Object.entries(finishedKeys(s.slice(0, i)))) assert.deepEqual(v, samples[0].sample[k]);
  assert.deepEqual(finishedKeys('{"a":"x, \\"y\\"","b":{"c":[1,'), { a: 'x, "y"' });
});
test('bad AI output still becomes a full page', () => {
  for (const raw of [null, {}, { design: 'x', brand: 'red', services: { items: 'no' } && { items: [{ name: '' }] }, pages: [{ name: 'zz' }], photos: [{ n: 99 }] }]) { const b = makeBrief(samples.find(s => extraPages(makeBrief(s, { full: true })).length), { full: true }); const h = renderPage(context({ brief: b, spec: normalize(raw, b) }), 'How it works'); assert.ok(h.includes('</html>') && !/undefined|NaN|\[object/.test(h)); }
});
test('failed lines fall back to safe ones', () => { const l = samples.find(x => x.id === 'sample-plumber'), b = makeBrief(l), s = normalize(l.sample, b); useSafe(s, b, 'services.items.0.text'); useSafe(s, b, 'services.items.1.name'); useSafe(s, b, 'about.text'); sweep(s, b); assert.equal(s.services.items.length, 4); assert.deepEqual(audit(s, knownText(b)), []); });
test('nothing typed in the form can become code', () => {
  const x = '"><script>alert(1)</script><img src=x onerror=alert(1)>', b = makeBrief({ ...samples[0], business: x, city: x, tradeOther: x, trade: 'Something else', pages: ['Home', x, 'About'], name: x }, { full: true }), h = renderPage(context({ brief: b, spec: normalize({ headline: x, about: { title: x, text: x } }, b), owner: true }), 'Home');
  assert.ok(!/<script>alert|<img src=x/.test(h)); assert.equal(esc(`<a b="'">`), '&lt;a b=&quot;&#39;&quot;&gt;');
});
test('owner photos go where they asked, stock only fills gaps', () => {
  const m = (n, section) => ({ key: `leads/x/${n}.jpg`, type: 'image/jpeg', name: n, section, note: '' });
  const b = makeBrief({ ...samples[0], mediaPermission: true, media: [m('a', 'Gallery'), m('b', 'About'), m('c', 'Top of the home page'), m('d', 'Services')] }), p = placePhotos(b, one(normalize({}, b)));
  assert.deepEqual([p.hero.ref, p.about.ref, p.v0.ref, p.gallery[0].ref], ['own:2', 'own:1', 'own:3', 'own:0']);
  assert.equal(makeBrief({ ...samples[0], mediaPermission: false, media: [m('a')] }).media.length, 0);
});
test('small helpers', () => {
  assert.equal(slugify("Bob's Pizza & Café"), 'bobs-pizza-and-cafe'); assert.equal(slugify('日本'), 'preview');
  assert.deepEqual(colorsFromText('navy and gold'), ['#17305c', '#c79a2f']); assert.equal(tidy('Fast — and clean!', 50), 'Fast, and clean.');
  assert.equal(siteUrl('https://maps.google.com/x'), null); assert.equal(siteUrl('https://maps.app.goo.gl/x'), null); assert.equal(siteUrl('http://169.254.169.254/'), null); assert.equal(siteUrl('joesplumbing.com'), 'https://joesplumbing.com/'); assert.equal(siteUrl('Nike'), null);
  assert.ok(!validLead({ business: 'a', trade: 'b', name: 'c', email: 'x@y', phone: '' })); assert.ok(validLead({ business: 'a', trade: 'b', name: 'c', email: 'x@y.com' }));
});
test('a free preview is one home page, whatever pages the form sends', () => {
  for (const pages of [undefined, [], ['Home', 'Services', 'FAQ']]) { const b = makeBrief({ ...samples[0], pages }), h = renderPage(context({ brief: b, spec: normalize(samples[0].sample, b) }), 'Home');
    assert.deepEqual(b.pages, ['Home']); assert.ok(!schemaFor(b).properties.pages && !/^pages:/m.test(systemFor(b)));
    for (const [, id] of h.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes('href="#p-services"')); }
  const f = makeBrief({ ...samples[0], pages: ['Home', 'FAQ'] }, { full: true }); assert.ok(schemaFor(f).properties.pages && /^pages:/m.test(systemFor(f)));
});
test('the photo choice on the form is followed', () => {
  const m = n => Array.from({ length: n }, (_, i) => ({ key: `leads/x/${i}.jpg`, type: i === 1 ? 'video/mp4' : 'image/jpeg', name: 'p', section: i === 2 ? 'Gallery' : '' }));
  const show = (o, design) => { const b = makeBrief({ ...samples[0], mediaPermission: true, media: [], placeId: 'FAKE_place_0001', ...o }), h = renderPage(context({ brief: b, spec: design(normalize(samples[0].sample, b)), google: true }), 'Home'); return h.match(/<main>[\s\S]*<\/main>/)[0]; };
  for (const [name, design] of [...OLD, ...NEW]) {
    for (const n of [1, 2, 3, 8]) { const h = show({ photos: 'own', media: m(n) }, design), own = [...h.replace(/<div aria-hidden="true">[\s\S]*?<\/section>/, '').matchAll(/(?:src)="[^"]*media\/(\d)/g)].map(x => x[1]); assert.ok(!/_a\/stock| data-g[ >]/.test(h), `${name} ${n}`); assert.equal(new Set(own).size, own.length, 'no photo twice'); assert.equal(own.length, n, `every photo is shown: ${name} ${n}`); }
    assert.match(show({ photos: 'own' }, design), /_a\/stock/); // nothing arrived, so stock fills in
    const s = show({ photos: 'stock' }, design); assert.ok(/_a\/stock/.test(s) && !/ data-g[ >]/.test(s) && /data-google/.test(s)); // rating and reviews stay
    assert.match(show({ photos: 'google' }, design), / data-g[ >]/); const both = show({ photos: 'google+own', media: m(2) }, design); assert.ok(/ data-g[ >]/.test(both) && /media\/0/.test(both));
  }
});
test('the page looks full without inventing anything', () => {
  const cities = JSON.parse(readFileSync(new URL('../assets/cities.json', import.meta.url)));
  for (const trade of Object.keys(TRADES)) for (const [design, dress] of [...OLD, ...NEW]) {
    const b = makeBrief({ ...samples[0], trade, tradeOther: '', about: '', city: 'Hialeah, FL', phone: '' }); b.near = nearby(cities, b.city); const h = renderPage(context({ brief: b, spec: dress(normalize({}, b)) }), 'Home'), main = h.match(/<main>[\s\S]*<\/main>/)[0];
    for (const id of ['services', ...(walkIn(b) ? [] : ['steps']), 'about', 'area', 'tips', 'contact']) assert.ok(new RegExp(`<section class="[^"]*" id="p-${id}">`).test(main), `${trade} ${design} ${id}`);
    assert.ok(!/\brat(ing|ed)\b|\breviews?\b|out of 5|\$\d|insured|since \d/i.test(main.replace(/<[^>]+>/g, ' ')), trade + ' ' + (main.replace(/<[^>]+>/g, ' ').match(/.{20}(rating|review|out of 5|insured|since).{20}/i) || '')); assert.ok(!/id="p-facts"(?! hidden)/.test(main));
    const pics = [...main.replace(/<details name="svc">[\s\S]*?<\/details>/g, '').replace(/<div aria-hidden="true">[\s\S]*?<\/div><\/div><\/section>/, '').replace(/<a class="chip svc"[\s\S]*?<\/a>/, '').matchAll(/ src="[^"]*stock\/([\w-]+)\.webp/g)].map(x => x[1]); assert.ok(pics.length >= (/ /.test(design) ? 2 : 4), `${trade} ${design} has ${pics.length} photos`); if (b.stock.length > 6) assert.equal(new Set(pics).size, pics.length, `${trade} ${design} repeats a photo`);
    assert.ok(!/undefined|NaN|\[object/.test(h));
  }
});
test('facts strip shows only what passed the checks', () => {
  const b = makeBrief(samples.find(s => /Ernie/.test(s.business))), s = normalize({ ...samples.find(s => /Ernie/.test(s.business)).sample, facts: ['Two guys and a box truck', 'Licensed and insured', 'Since 2009'] }, b), bad = audit(s, knownText(b)).map(x => x.path);
  assert.deepEqual(bad, ['facts.1', 'facts.2']); bad.forEach(p => useSafe(s, b, p)); sweep(s, b); assert.deepEqual(s.facts, []);
});
test('the map only names real neighbours and only asks about them', () => {
  const cities = JSON.parse(readFileSync(new URL('../assets/cities.json', import.meta.url))), n = nearby(cities, 'Hialeah, FL'); assert.ok(n.pts.length >= 5 && n.pts.some(p => p.n === 'Miami' && p.y > 0)); assert.equal(nearby(cities, 'Nowhere, ZZ'), null); assert.equal(nearby(cities, ''), null);
  const b = makeBrief(samples.find(s => s.trade === 'Plumbing')); b.near = n; const said = new Set(); for (let i = 0; i < 24; i++) for (const where of ['go', 'visit', 'either']) { const { title, text } = safeSpec({ ...b, business: 'Shop ' + i, where }).area; said.add(text); assert.match(text, /\b(ask|tell|call|write|send)\b/i); assert.doesNotMatch(text, /\bwe (serve|cover|work in|go to)\b/i); assert.ok((title + text).includes('Hialeah') || where, title); } assert.ok(said.size > 8, 'sites next to each other do not share the sentence');
});

const hue = h => toOklch(h)[2], png = (w, h, f) => { const p = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(f(x, y), (y * w + x) * 4); return p; };
test('a red and green logo gives a red and green site', () => {
  const logo = png(64, 64, (x, y) => y < 8 || y > 55 ? [0, 0, 0, 0] : x < 38 ? [200, 32, 47, 255] : [31, 122, 61, 255]), info = logoInfo(logo, 64, 64);
  assert.equal(info.colors.length, 2); assert.ok(Math.abs(hue(info.colors[0]) - hue('#c8202f')) < 8 && Math.abs(hue(info.colors[1]) - hue('#1f7a3d')) < 8, info.colors.join()); assert.equal(info.plate, '#ffffff');
  // the logo wins over colors they typed, and the site uses only its colors
  const b = useLogo(makeBrief({ ...samples[0], colors: { choice: 'I have colors in mind', text: 'navy and gold' } }), info); b.look = chooseLook(b); assert.equal(b.colorsFrom, 'logo');
  const l = normalize({ brand: '#0000ff', second: '#0000ff' }, b).look; assert.ok(l.calm && !l.dark); assert.deepEqual([l.brand, l.second].sort(), [...info.colors].sort());
  assert.ok(!schemaFor(b).properties.brand, 'the AI is not asked for colors that are settled');
  const c = palette(l); assert.ok(info.colors.some(x => Math.abs(hue(c.deep) - hue(x)) < 12) && info.colors.some(x => Math.abs(hue(c.c1) - hue(x)) < 12) && toOklch(c.soft)[1] < 0.03, 'every colored area is one of their two colors');
});
test('other kinds of logos', () => {
  const ring = (bg, ink) => logoInfo(png(64, 64, (x, y) => Math.hypot(x - 32, y - 32) < 20 ? ink : bg), 64, 64);
  const black = ring([255, 255, 255, 255], [20, 20, 20, 255]); assert.deepEqual(black.colors, ['#1b1b1d']);
  const shop = useLogo(makeBrief({ ...samples[0], trade: 'Barber shop', colors: {}, link: '' }), black); assert.equal(shop.colorsFrom, 'trade'); for (let i = 0; i < 30; i++) { const l = chooseLook(shop, [], 'x' + i); assert.ok(!l.dark && !l.paper, 'a black logo in a white box needs a white page'); }
  assert.equal(ring([0, 0, 0, 0], [255, 255, 255, 255]).plate, '#1b1b1d'); // white with no background needs a dark plate
  const blue = ring([20, 60, 160, 255], [255, 255, 255, 255]); assert.equal(blue.colors.length, 1); assert.equal(blue.plate, '#143ca0'); // white on a blue square
  assert.equal(logoInfo(png(64, 64, () => [0, 0, 0, 0]), 64, 64), null);
  assert.deepEqual(svgInfo('<svg><path fill="#C8202F"/><path fill="#c8202f"/><path fill="#1f7a3d"/><path fill="#fff"/></svg>').colors, ['#c8202f', '#1f7a3d']);
});
test('colors: typed words, then the website through the AI, then the trade', () => {
  const m = o => makeBrief({ ...samples.find(s => s.trade === 'Plumbing'), colors: {}, link: '', ...o });
  assert.equal(m({ colors: { text: 'navy and yellow' } }).colorsFrom, 'asked'); assert.equal(m({}).colorsFrom, 'trade');
  const w = m({ link: 'joesplumbing.com' }); assert.equal(w.colorsFrom, 'ai'); assert.ok(schemaFor(w).properties.brand); assert.equal(normalize({ brand: '#0f6e73', second: '#f3a738', dark: false }, w).look.brand, '#0f6e73');
  assert.ok(GUIDES.Plumbing.p.some(p => p[0] === m({}).look.brand));
});
test('no two customers in a trade get the same look', () => {
  for (const trade of [...Object.keys(TRADES), 'Something else']) { const used = [];
    for (let i = 0; i < 25; i++) { const l = chooseLook(makeBrief({ ...samples[0], id: 'c' + i, trade, tradeOther: '', colors: {}, link: '' }), used); assert.ok(FONTS[l.type][l.font]); assert.ok(!used.some(u => sameLook(u, l)), `${trade} customer ${i + 1}`); const z = used[0]; assert.ok(!z || l.font !== z.font && l.kits.hero !== z.kits.hero && l.kits.services !== z.kits.services, `${trade}: neighbours look different`); used.unshift({ ...l, order: l.order.join() }); } }
  // Same color request from everyone: layout and lettering still change.
  const used = [], first = new Set(); for (let i = 0; i < 12; i++) { const l = chooseLook(makeBrief({ ...samples[0], id: 'n' + i, trade: 'Plumbing', colors: { text: 'navy' } }), used); first.add(l.kits.hero + l.font); used.unshift({ ...l, order: l.order.join() }); } assert.ok(first.size >= 9, String(first.size));
  const b = makeBrief(samples.find(s => s.trade === 'Plumbing')); b.usedTops = ['plumb-1']; assert.notEqual(normalize({ tops: ['plumb-1', 'plumb-6', 'plumb-13'] }, b).look.top, 'plumb-1');
});
test('the owner sees locked pages, visitors see section links, and nobody gets editing controls', () => {
  for (const [trade, third] of [['Plumbing', 'Service area'], ['Restaurant or food', 'Catering'], ['Auto repair', 'About']]) {
    const b = makeBrief({ ...samples[0], trade, tradeOther: '' }), page = o => renderPage(context({ brief: b, spec: normalize(samples[0].sample, b), ...o }), 'Home'), own = page({ owner: true }), guest = page({});
    assert.ok(own.includes(`data-page="2">${third}`) && own.includes('/buy">Get this website')); assert.ok(!/data-page|data-open/.test(guest) && guest.includes('href="#p-services"')); assert.ok(!/data-text|data-photo|contenteditable/i.test(own));
    const box = ownerBox({ base: '/p/x', until: 'January 12', wanted: false, brief: b }); assert.ok(box.includes('Save my changes') && box.includes(third) && box.includes('$200') && !/undefined|72 hours|guarantee/i.test(box));
  }
});
test('a trade typed by hand gets fitting photos or none', () => {
  const b = makeBrief({ ...samples[0], trade: 'Something else', tradeOther: 'pickle maker', colors: {}, link: '' }), html = raw => renderPage(context({ brief: b, spec: normalize(raw, b) }), 'Home').match(/<main>[\s\S]*<\/main>/)[0];
  assert.deepEqual(b.stock, []); assert.ok(!/_a\/stock/.test(html({})) && /noph/.test(html({}))); assert.match(html({ fitting: ['detail-1', 'nope'], tops: ['detail-1'] }), /stock\/detail-1/); assert.ok(schemaFor(b).properties.fitting);
  assert.ok(schemaFor(makeBrief({ ...samples[0], trade: 'Plumbing' })).properties.fitting, 'every trade: leave out photos that do not suit this one'); { const pl = makeBrief({ ...samples[0], trade: 'Plumbing' }); assert.ok(normalize({ ...samples[0].sample, fitting: ['plumb-1'] }, pl).stock.length > 4, 'one photo is not a set') }; assert.ok(schemaFor(makeBrief({ ...samples[0], trade: 'Restaurant or food' })).properties.fitting); assert.match(makeBrief({ ...samples[0], business: 'Taco Loco', trade: 'Restaurant or food' }).stock[0], /food-2|truck/); assert.match(makeBrief({ ...samples[0], trade: 'Something else', tradeOther: 'car cleaning' }).stock[0], /^detail/);
});

test('a typed trade gets the three pages the AI chose, and a bad answer falls back', () => {
  const b = makeBrief({ ...samples[0], trade: '', tradeOther: 'Piano tuner' }), pages = [{ name: 'Tuning', line: 'What a tuning includes.' }, { name: 'Repairs', line: 'What you fix.' }, { name: 'Contact', line: 'How to reach you.' }];
  const names = site => sitePages(b, normalize({ ...samples[0].sample, site }, b)).map(p => p.name).join();
  assert.equal(names({ customers: 'we_go', pages }), 'Home,Tuning,Repairs,Contact'); assert.equal(names({ customers: 'we_go', pages: pages.slice(1) }), 'Home,Services,About,Contact');
  for (const t of Object.keys(TRADES)) { const p = sitePages(makeBrief({ ...samples[0], trade: t, tradeOther: '' })); assert.equal(new Set(p.map(x => x.name)).size, 4, t); assert.ok(p.every(x => !/in one place/.test(x.line)), t); }
});
test('locked pages always fit the kind of business, whatever the AI answers', () => {
  const names = (lead, chosen, customers) => { const b = makeBrief({ ...samples[0], about: '', business: 'Rosa', trade: 'Something else', tradeOther: '', ...lead }); return sitePages(b, normalize({ ...samples[0].sample, site: { label: 'X', customers, pages: chosen.map(name => ({ name, line: 'x' })) } }, b)).slice(1).map(p => p.name); };
  const eq = (lead, chosen, customers, want) => assert.equal(names(lead, chosen, customers).join(), want), bad = ['Services', 'Service area', 'Get a quote'];
  eq({ trade: 'Restaurant or food' }, bad, 'we_go', 'Menu,Catering,Location & hours'); eq({ tradeOther: 'arepas' }, bad, 'either', 'Menu,Catering,Location & hours');
  eq({ tradeOther: 'tire shop' }, ['Menu', 'Service area', 'Blog'], 'come_in', 'Tires & services,Get a quote,Location & hours'); eq({ trade: 'Barber shop' }, ['Services & prices', 'Service area', 'Book a chair'], 'we_go', 'Services & prices,Book a chair,Gallery');
  eq({ tradeOther: 'piano tuner' }, ['Tuning', 'Location & hours', 'Contact'], 'we_go', 'Tuning,Contact,Services'); eq({ tradeOther: 'bowling alley' }, ['Lanes', 'Parties', 'Service area'], 'come_in', 'Lanes,Parties,Location & hours');
  eq({ tradeOther: 'restaurant and car wash' }, ['Menu', 'Car wash', 'Location & hours'], 'come_in', 'Menu,Car wash,Location & hours'); eq({ trade: 'Plumbing' }, ['Contact', 'Get a quote', 'Location & hours'], 'come_in', 'Contact,Services,Service area');
  // Every trade in the form and every typed kind, against every silly answer: always three different pages, one of them a way to act.
  const silly = ['Menu', 'Services', 'Service area', 'Location & hours', 'Get a quote', 'Contact', 'Shop', 'Blog', 'Gallery', 'Our work', 'Where we go', 'Rooms'], kinds = [...Object.keys(TRADES).map(trade => ({ trade })), ...TRADE_LIST.map(tradeOther => ({ tradeOther }))];
  kinds.forEach((lead, i) => { for (const customers of ['come_in', 'we_go', 'either']) { const chosen = [0, 1, 2].map(k => silly[(i * 5 + k * (1 + i % 4)) % silly.length]), n = names(lead, chosen, customers), at = JSON.stringify([lead, customers, chosen, n]);
    assert.equal(new Set(n).size, 3, at); assert.ok(n.some(x => /^(Contact|Get a quote|Book|Check a date|Location|Visit|Find the truck|Catering)/.test(x)), at); assert.ok(!n.some(x => /^(Shop|Blog)$/.test(x)), at); if (n.includes('Menu') && lead.trade) assert.ok(/food|Food|Bakery/.test(lead.trade), at); if (n.includes('Location & hours')) assert.ok(!n.some(x => /Service area|Where we go/.test(x)), at); } });
});
test('owners can swap, add and remove pages, and added ones cost $30 each', () => {
  const b = makeBrief({ ...samples[0], trade: 'Barber shop', tradeOther: '' }), go = (tabs, d) => changePages(b, null, tabs, d), names = t => t.map(p => p.name).join();
  const a = go(null, { op: 'swap', i: 1, name: ' our <b>team</b> ' }); assert.equal(names(a), 'Services & prices,Our b team b,Booking'); assert.equal(money(a), '');
  assert.equal(go(null, { op: 'swap', i: 1, name: 'booking' }), 'twice'); assert.equal(go(null, { op: 'swap', i: 9, name: 'X y' }), 'bad'); assert.equal(go(null, { op: 'drop', i: 0 }), 'bad', 'never fewer than four pages'); assert.equal(go(null, { op: 'add', name: 'Home' }), 'twice');
  let t = go(null, { op: 'add', name: 'Prices' }); t = go(t, { op: 'add', name: 'Events' }); assert.match(money(t), /\$60 one time.*2 extra pages/); assert.equal(names(go(t, { op: 'drop', i: 3 })), 'Services & prices,Gallery,Booking,Events');
  for (const n of 'abcd') t = go(t, { op: 'add', name: 'Page ' + n }); assert.equal(go(t, { op: 'add', name: 'One more' }), 'full');
  assert.equal(sitePages(makeBrief({ ...samples[0], trade: '', tradeOther: 'Zorbing' })).map(p => p.name).join(), 'Home,Services,About,Contact');
});
test('text stays readable on the big areas in the color of a logo', () => {
  for (const [brand, second, plate] of [['#d4202c', '#ffc21a', '#d4202c'], ['#0f8a86', '#f08a24', '#ffffff'], ['#c62828', '#2e7d32', '#ffffff'], ['#ffd21f', '#1b1b1d', '#ffd21f'], ['#17335c', '#17335c', '#17335c'], ['#8fbf26', '#17305c', '#8fbf26'], ['#e0368c', '#8fd0dd', '#e0368c'], ['#7a57b5', '#ffd66b', '#7a57b5']]) {
    const p = palette({ brand, second, plate, calm: true }); for (const [a, b, min] of [['on1', 'c1', 3.4], ['em1', 'c1', 3], ['onB1', 'b1', 4.5], ['onDeep', 'deep', 4.5], ['deepPop', 'deep', 4.5], ['ink', 'soft', 4.5], ['muted', 'soft', 4.5]]) assert.ok(contrast(p[a], p[b]) >= min, `${a}/${b} ${contrast(p[a], p[b]).toFixed(2)} for ${brand} ${second}`); assert.ok(contrast(p.b1, p.c1) >= 1.7, 'button stands out on ' + brand);
  }
});
test('a typed trade reads the way it should, and skips sections that make no sense for it', () => {
  const b = makeBrief({ ...samples[0], trade: 'Something else', tradeOther: 'i cut hair', city: 'Hialeah, FL' }); b.near = nearby(JSON.parse(readFileSync(new URL('../assets/cities.json', import.meta.url))), b.city);
  const page = site => renderPage(context({ brief: b, spec: normalize({ ...samples[0].sample, site }, b) }), 'Home'), pages = ['Cuts', 'Prices', 'Visit us'].map(name => ({ name, line: 'x' }));
  const h = page({ label: 'Barber', customers: 'come_in', pages, more: [], steps: true, map: true }); assert.ok(!/i cut hair/i.test(h) && /Barber in Hialeah/.test(h) && /class="[^"]*" id="p-steps"/.test(h) && /(Find us in|We are in|Stop by in) Hialeah|Hialeah is home/.test(h));
  const w = page({ label: 'Author', customers: 'either', pages, more: [], steps: false, map: false }); assert.ok(!/id="p-steps"/.test(w) && !/id="p-area"(?! hidden)/.test(w) && !/How it works/.test(w));
});
test('a button that says See goes to what they offer, others go to the message form', () => {
  const b = makeBrief(samples[0]), at = cta => /<a class="btn[^"]*" href="([^"]+)"/.exec(renderPage(context({ brief: b, spec: { ...normalize(samples[0].sample, b), cta } }), 'Home').split('id="p-hero"')[1])[1];
  assert.match(at('See the menu'), /#p-services$/); assert.equal(renderPage(context({ brief: b, spec: { ...normalize(samples[0].sample, b), cta: 'See the menu' } }), 'Home').split('id="p-hero"')[1].split('</section>')[0].match(/See the menu/g).length, 1); assert.doesNotMatch(at('Book a table'), /p-services/);
});
test('the row of tabs never repeats the button beside it, and headings kept for next time name nobody', () => {
  const b = makeBrief({ ...samples[0], trade: 'Something else', tradeOther: 'goat yoga' }), site = { label: 'Goat Yoga', customers: 'come_in', pages: ['Classes', 'Meet the goats', 'Book a class'].map(name => ({ name, line: 'x' })), more: [], steps: true, map: true }, spec = { ...normalize({ ...samples[0].sample, site }, b), cta: 'Book a class' };
  const h = renderPage(context({ brief: b, spec, owner: true }), 'Home').split('</header>')[0], [row, menu] = [h.split('class="links"')[1].split('</nav>')[0], h.split('class="fold"')[1]]; assert.ok(/Meet the goats/.test(row) && /Book a class/.test(menu));
  assert.equal(row.match(/data-page/g).length, 3, 'the owner sees all three locked pages'); assert.equal((h.split('class="go"')[1].split('</div>')[0].match(/Book a class/g) || []).length, 0, 'the button beside them says something else');
  assert.ok(headings({ ...spec, headline: `Welcome to ${b.business}` }, b).every(x => !x.includes(b.business)));
});
test('the total is right for every mix, and nothing that is not for sale yet can be charged', () => {
  const t = (...a) => { const c = cartOf(...a); return [c.today, c.monthly]; };
  assert.deepEqual(t(0), [200, 200]); assert.deepEqual(t(2), [260, 200]); assert.deepEqual(t(0, ['logo']), [300, 200]); assert.deepEqual(t(3, ['logo']), [390, 200]);
  assert.deepEqual(t(2, ['mct', 'lead', 'cards', 'cards100', 'merch', 'web', 'page', '__proto__']), [260, 200]); assert.deepEqual(t(-4), [200, 200]);
});
test('a hard moment gets quiet colors, unless the owner has their own', () => {
  const lead = { ...samples[0], trade: 'Something else', tradeOther: 'crime scene cleaning', colors: {} }, site = serious => ({ label: 'Crime Scene Cleaning', customers: 'we_go', serious, steps: true, map: true, pages: ['Services', 'Prices', 'Contact'].map(name => ({ name, line: 'What people need to know first' })), more: [] });
  for (let i = 0; i < 12; i++) { const b = makeBrief({ ...lead, id: 'quiet' + i }), s = normalize({ ...samples[0].sample, site: site(true) }, b); assert.ok(['linen', 'studio', 'frame'].includes(s.look.type), s.look.type); assert.ok(toOklch(s.look.brand)[1] < 0.07, s.look.brand); assert.ok(!s.look.dark); }
  const own = makeBrief({ ...lead, colors: { choice: 'I have colors in mind', text: 'red' } }); if (own.colorsFrom !== 'trade') assert.equal(normalize({ ...samples[0].sample, site: site(true) }, own).look.brand, own.look.brand);
});
test('ten pages is the most, on the page and in the bill', () => {
  const b = makeBrief({ ...samples[0] }), spec = normalize(samples[0].sample, b); let tabs; for (const n of ['Prices', 'Gallery', 'Blog', 'Events', 'Team', 'Careers']) { tabs = changePages(b, spec, tabs, { op: 'add', name: n }); assert.ok(Array.isArray(tabs), n + tabs); }
  assert.equal(sitePages(b, spec, tabs).length, 10); assert.equal(changePages(b, spec, tabs, { op: 'add', name: 'News' }), 'full'); assert.match(pageList({ brief: b, spec, tabs }), /That is 10 pages, the most/); assert.equal(cartOf(6).today, 380); assert.equal(cartOf(9).today, 380);
});
test('one card size per order, once cards are for sale', () => {
  assert.equal(cartOf(0, ['cards100', 'cards300']).today, 200, 'not for sale yet');
  const c = ITEMS.filter(x => x.group === 'cards'), was = c.map(x => [x.usd, x.off]); c.forEach(x => { x.off = ''; });
  assert.equal(cartOf(0, ['cards100', 'cards300']).today, 275); assert.equal(cartOf(0, ['cards300', 'cards100']).today, 259); assert.equal(cartOf(0, ['cards500']).monthly, 200); c.forEach((x, i) => { [x.usd, x.off] = was[i]; });
});
