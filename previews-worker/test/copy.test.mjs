import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { makeBrief, slugify, validLead } from '../src/brief.js';
import { problems, knownText, tidy } from '../src/check.js';
import { normalize, audit, finishedKeys, safeSpec, useSafe, sweep, extraPages, schemaFor, systemFor, DESIGN_IDS } from '../src/spec.js';
import { palette, contrast, colorsFromText, logoInfo, svgInfo, toOklch } from '../src/color.js';
import { FONTS } from '../src/fonts.js';
import { GUIDES } from '../src/guides.js';
import { chooseLooks, useLogo, sameLook } from '../src/looks.js';
import { TRADES } from '../src/trades.js';
import { context, renderPage, swatches, esc, placePhotos } from '../src/render.js';
import { siteUrl } from '../src/reader.js';
import { nearby } from '../src/near.js';

const samples = readdirSync(new URL('./samples/', import.meta.url)).map(f => JSON.parse(readFileSync(new URL('./samples/' + f, import.meta.url))));
// One look in a given design, and a spec flattened to its first look (what placePhotos gets).
const only = (s, design, font) => ({ ...s, looks: [{ ...s.looks[0], design, font: font || Object.keys(FONTS[design])[0] }] }), one = s => ({ ...s, ...s.looks[0] });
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
    for (const [a, b] of [['ink', 'bg'], ['ink', 'soft'], ['muted', 'bg'], ['muted', 'soft'], ['onAccent', 'accent'], ['onPop', 'pop'], ['onDeep', 'deep'], ['link', 'soft'], ['link', 'bg'], ['deepLink', 'deep'], ['deepPop', 'deep']]) assert.ok(contrast(p[a], p[b]) >= 4.5, `${a}/${b} ${contrast(p[a], p[b]).toFixed(2)} for ${brand} ${second} ${dark} ${paper}`); }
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
  assert.ok(!validLead({ business: 'a', trade: 'b', name: 'c', email: 'x@y', phone: '' })); assert.ok(validLead({ business: 'a', trade: 'b', name: 'c', email: 'x@y.com' })); assert.equal(swatches({}).length, 8);
});
test('a free preview is one home page, whatever pages the form sends', () => {
  for (const pages of [undefined, [], ['Home', 'Services', 'FAQ']]) { const b = makeBrief({ ...samples[0], pages }), h = renderPage(context({ brief: b, spec: normalize(samples[0].sample, b) }), 'Home');
    assert.deepEqual(b.pages, ['Home']); assert.ok(!schemaFor(b).properties.pages && !/^pages:/m.test(systemFor(b)));
    for (const [, id] of h.matchAll(/href="#([^"]+)"/g)) assert.ok(h.includes(`id="${id}"`), id); assert.ok(h.includes('href="#p-services"')); }
  const f = makeBrief({ ...samples[0], pages: ['Home', 'FAQ'] }, { full: true }); assert.ok(schemaFor(f).properties.pages && /^pages:/m.test(systemFor(f)));
});
test('the photo choice on the form is followed', () => {
  const m = n => Array.from({ length: n }, (_, i) => ({ key: `leads/x/${i}.jpg`, type: i === 1 ? 'video/mp4' : 'image/jpeg', name: 'p', section: i === 2 ? 'Gallery' : '' }));
  const show = (o, design) => { const b = makeBrief({ ...samples[0], mediaPermission: true, media: [], placeId: 'FAKE_place_0001', ...o }), h = renderPage(context({ brief: b, spec: only(normalize(samples[0].sample, b), design), google: true }), 'Home'); return h.match(/<main>[\s\S]*<\/main>/)[0]; };
  for (const design of DESIGN_IDS) {
    for (const n of [1, 2, 3, 8]) { const h = show({ photos: 'own', media: m(n) }, design), own = [...h.matchAll(/(?:src)="[^"]*media\/(\d)/g)].map(x => x[1]); assert.ok(!/_a\/stock| data-g[ >]/.test(h), `${design} ${n}`); assert.equal(new Set(own).size, own.length, 'no photo twice'); assert.equal(own.length, n, `every photo is shown: ${design} ${n}`); }
    assert.match(show({ photos: 'own' }, design), /_a\/stock/); // nothing arrived, so stock fills in
    const s = show({ photos: 'stock' }, design); assert.ok(/_a\/stock/.test(s) && !/ data-g[ >]/.test(s) && /data-google/.test(s)); // rating and reviews stay
    assert.match(show({ photos: 'google' }, design), / data-g[ >]/); const both = show({ photos: 'google+own', media: m(2) }, design); assert.ok(/ data-g[ >]/.test(both) && /media\/0/.test(both));
  }
});
test('the page looks full without inventing anything', () => {
  const cities = JSON.parse(readFileSync(new URL('../assets/cities.json', import.meta.url)));
  for (const trade of Object.keys(TRADES)) for (const design of DESIGN_IDS) {
    const b = makeBrief({ ...samples[0], trade, tradeOther: '', about: '', city: 'Hialeah, FL', phone: '' }); b.near = nearby(cities, b.city); const h = renderPage(context({ brief: b, spec: only(normalize({}, b), design) }), 'Home'), main = h.match(/<main>[\s\S]*<\/main>/)[0];
    for (const id of ['services', 'steps', 'about', 'area', 'tips', 'contact']) assert.ok(new RegExp(`<section class="[^"]*" id="p-${id}">`).test(main), `${trade} ${design} ${id}`);
    assert.ok(!/\brat(ing|ed)\b|\breviews?\b|out of 5|\$\d|insured|since \d/i.test(main.replace(/<[^>]+>/g, ' ')), trade + ' ' + (main.replace(/<[^>]+>/g, ' ').match(/.{20}(rating|review|out of 5|insured|since).{20}/i) || '')); assert.ok(/id="p-facts" hidden/.test(main));
    const pics = [...main.matchAll(/ src="[^"]*stock\/([\w-]+)\.webp/g)].map(x => x[1]); assert.ok(pics.length >= 4, `${trade} ${design} has ${pics.length} photos`); if (b.stock.length > 6) assert.equal(new Set(pics).size, pics.length, `${trade} ${design} repeats a photo`);
    assert.ok(!/undefined|NaN|\[object/.test(h));
  }
});
test('facts strip shows only what passed the checks', () => {
  const b = makeBrief(samples.find(s => /Ernie/.test(s.business))), s = normalize({ ...samples.find(s => /Ernie/.test(s.business)).sample, facts: ['Two guys and a box truck', 'Licensed and insured', 'Since 2009'] }, b), bad = audit(s, knownText(b)).map(x => x.path);
  assert.deepEqual(bad, ['facts.1', 'facts.2']); bad.forEach(p => useSafe(s, b, p)); sweep(s, b); assert.deepEqual(s.facts, []);
});
test('the map only names real neighbours and only asks about them', () => {
  const cities = JSON.parse(readFileSync(new URL('../assets/cities.json', import.meta.url))), n = nearby(cities, 'Hialeah, FL'); assert.ok(n.pts.length >= 5 && n.pts.some(p => p.n === 'Miami' && p.y > 0)); assert.equal(nearby(cities, 'Nowhere, ZZ'), null); assert.equal(nearby(cities, ''), null);
  const b = makeBrief(samples.find(s => s.trade === 'Plumbing')); b.near = n; assert.match(safeSpec(b).area.text, /^Are you near .*\?/);
});

const hue = h => toOklch(h)[2], png = (w, h, f) => { const p = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(f(x, y), (y * w + x) * 4); return p; };
test('a red and green logo gives a red and green site', () => {
  const logo = png(64, 64, (x, y) => y < 8 || y > 55 ? [0, 0, 0, 0] : x < 38 ? [200, 32, 47, 255] : [31, 122, 61, 255]), info = logoInfo(logo, 64, 64);
  assert.equal(info.colors.length, 2); assert.ok(Math.abs(hue(info.colors[0]) - hue('#c8202f')) < 8 && Math.abs(hue(info.colors[1]) - hue('#1f7a3d')) < 8, info.colors.join()); assert.equal(info.plate, '#ffffff');
  // the logo wins over colors they typed, and all three looks use only its colors
  const b = useLogo(makeBrief({ ...samples[0], colors: { choice: 'I have colors in mind', text: 'navy and gold' } }), info); b.looks = chooseLooks(b); assert.equal(b.colorsFrom, 'logo');
  for (const l of normalize({ design: b.looks[2].design, brand: '#0000ff', second: '#0000ff' }, b).looks) assert.deepEqual([l.brand, l.second].sort(), [...info.colors].sort());
  assert.ok(!schemaFor(b).properties.brand, 'the AI is not asked for colors that are settled'); assert.ok(swatches(b).some(x => x.name === 'Colors you typed'));
});
test('other kinds of logos', () => {
  const ring = (bg, ink) => logoInfo(png(64, 64, (x, y) => Math.hypot(x - 32, y - 32) < 20 ? ink : bg), 64, 64);
  assert.deepEqual(ring([255, 255, 255, 255], [20, 20, 20, 255]).colors, ['#1b1b1d']); // black on white
  assert.equal(ring([0, 0, 0, 0], [255, 255, 255, 255]).plate, '#1b1b1d'); // white with no background needs a dark plate
  const blue = ring([20, 60, 160, 255], [255, 255, 255, 255]); assert.equal(blue.colors.length, 1); assert.equal(blue.plate, '#143ca0'); // white on a blue square
  assert.equal(logoInfo(png(64, 64, () => [0, 0, 0, 0]), 64, 64), null);
  assert.deepEqual(svgInfo('<svg><path fill="#C8202F"/><path fill="#c8202f"/><path fill="#1f7a3d"/><path fill="#fff"/></svg>').colors, ['#c8202f', '#1f7a3d']);
});
test('colors: typed words, then the website through the AI, then the trade', () => {
  const m = o => makeBrief({ ...samples.find(s => s.trade === 'Plumbing'), colors: {}, link: '', ...o });
  assert.equal(m({ colors: { text: 'navy and yellow' } }).colorsFrom, 'asked'); assert.equal(m({}).colorsFrom, 'trade');
  const w = m({ link: 'joesplumbing.com' }); assert.equal(w.colorsFrom, 'ai'); assert.ok(schemaFor(w).properties.brand); assert.equal(normalize({ brand: '#0f6e73', second: '#f3a738', dark: false }, w).looks[0].brand, '#0f6e73');
  assert.ok(m({}).looks.every(l => GUIDES.Plumbing.p.some(p => p[0] === l.brand)));
});
test('three looks: always three designs, three letterings, three color sets, three opening photos', () => {
  for (const trade of [...Object.keys(TRADES), 'Something else']) for (let i = 0; i < 6; i++) { const b = makeBrief({ ...samples[0], id: trade + i, trade, tradeOther: '', colors: {}, link: '' }), L = normalize({}, b).looks;
    for (const k of ['design', 'font', 'brand', 'top']) assert.equal(new Set(L.map(l => l[k])).size, 3, `${trade} ${k}`); for (const l of L) assert.ok(FONTS[l.design][l.font]); }
});
test('no two customers in a trade get the same look', () => {
  for (const trade of ['Plumbing', 'Cleaning', 'Restaurant or food', 'Roofing']) { const used = [];
    for (let i = 0; i < 25; i++) { const L = chooseLooks(makeBrief({ ...samples[0], id: 'c' + i, trade, colors: {}, link: '' }), used); for (const l of L) assert.ok(!used.some(u => sameLook(u, l)), `${trade} customer ${i + 1}`); used.unshift(...L); }
    for (let i = 1; i < 25; i++) { const a = used[i * 3], z = used[(i - 1) * 3]; assert.ok(a.design !== z.design || a.font !== z.font, 'neighbours open differently'); } }
  // Same color request from everyone: layout and lettering still change.
  const used = [], first = new Set(); for (let i = 0; i < 12; i++) { const L = chooseLooks(makeBrief({ ...samples[0], id: 'n' + i, trade: 'Plumbing', colors: { text: 'navy' } }), used); first.add(L[0].design + L[0].font); used.unshift(...L); } assert.ok(first.size >= 9, String(first.size));
  const b = makeBrief(samples.find(s => s.trade === 'Plumbing')); b.usedTops = ['plumb-1']; assert.notEqual(normalize({ tops: ['plumb-1', 'plumb-6', 'plumb-13'] }, b).looks[0].top, 'plumb-1');
});
test('switching looks keeps the words and changes the page', () => {
  const b = makeBrief(samples[0]), s = normalize(samples[0].sample, b), h = [0, 1, 2].map(pick => renderPage(context({ brief: b, spec: s, edit: { pick, text: { headline: 'My own headline' } } }), 'Home'));
  for (const x of h) assert.ok(x.includes('My own headline</h1>') && !/undefined|NaN|\[object/.test(x)); assert.equal(new Set(h.map(x => /<body class="(d-\w+)/.exec(x)[1])).size, 3);
});
