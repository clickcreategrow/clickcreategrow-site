// Turns a brief + spec + the owner's changes into finished pages. Six designs share this file;
// each has its own page openings and service layouts here and its own look in designs.js.
import { PHOTOS } from './stock-photos.js';
import { palette, cssVars } from './color.js';
import { BASE_CSS, DESIGNS } from './designs.js';
import { fontCss } from './fonts.js';
import { pageSlug } from './brief.js';
import { getPath, setPath } from './spec.js';
import { GOOGLE_CSS, googleScript } from './google.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const digits = s => String(s || '').replace(/\D/g, '');
const tel = p => { const d = digits(p); return d.length === 10 ? '+1' + d : '+' + d; };
export const phoneText = p => { const d = digits(p).replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(p); };

const ICON = {
  phone: '<path d="M6.6 3.5 9 4l1.2 4-2 1.6a12 12 0 0 0 6.2 6.2l1.6-2 4 1.2.5 2.4c.2 1.2-.7 2.6-2 2.6C10.5 20 4 13.5 4 5.5c0-1.3 1.4-2.2 2.6-2z"/>',
  menu: '<path d="M4 8h16M4 16h16"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', pin: '<path d="M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

/* ---------- the owner's choices on top of the AI's spec ---------- */
// Color sets in the "Colors" panel. The first keeps each look as designed; the second turns the lights off or on.
export function swatches(brief) {
  const a = brief.askedColors, more = [['Evergreen', '#24543f', '#e2c36b'], ['Brick', '#a63a24', '#f0c9a0'], ['Harbor', '#12496b', '#f0a63c'], ['Plum', '#6d2b45', '#efc7b5'], ['Graphite', '#2a2d31', '#d8b26a'], ['Marigold', '#e8a317', '#27302f']];
  return [{ name: 'As designed' }, { name: 'Dark', flip: true }, ...(a ? [{ name: 'Colors you typed', ...a }] : []), ...more.map(([name, brand, second]) => ({ name, brand, second }))];
}
export function applyEdit(spec, edit = {}, brief) {
  const s = structuredClone(spec), look = s.looks[edit.pick] || s.looks[0], w = swatches(brief)[edit.look] || {};
  Object.assign(s, look, w.flip ? { dark: !look.dark, paper: false } : w.brand ? { brand: w.brand, second: w.second } : {}); delete s.looks;
  for (const [p, v] of Object.entries(edit.text || {})) if (typeof getPath(spec, p) === 'string' && String(v).trim()) setPath(s, p, String(v));
  s.services.items = s.services.items.map((x, k) => ({ ...x, k })).filter(x => !(edit.off || []).includes(x.k)); // k: its place in the AI's list
  for (const n of edit.added || []) s.services.items.push({ name: n, text: '' });
  return s;
}

/* ---------- photos: the owner's first, in the place they asked for; free stock only fills gaps ---------- */
const NEEDS = { corner: ['how'], crew: ['how'], studio: ['s0', 's1', 'how'], linen: ['s0', 'how'], frame: ['s0', 's1'], sunny: ['how'] };
const PICTURED = { corner: 3, crew: 3, studio: 4, linen: 3, frame: 4, sunny: 4 }; // how many services can show their own photo
const SLOTS = ['hero', 'about', 's0', 's1', 's2', 'how', 'v0', 'v1', 'v2', 'v3', 'v4', 'v5', 'g0', 'g1', 'g2', 'g3', 'g4', 'g5'];
export const stockRef = n => 'stock:' + n;
export function photoPool(brief, spec) {
  const alts = Object.fromEntries((spec.photos || []).map(p => [p.n, p]));
  const own = brief.media.map((m, n) => ({ ref: 'own:' + n, key: m.key, video: m.type.startsWith('video/'), alt: alts[n]?.alt || m.note || `${brief.business} photo ${n + 1}`,
    slot: ({ 'Top of the home page': 'hero', Gallery: 'gallery', About: 'about', Services: 'services', Reviews: 'gallery' })[m.section] || alts[n]?.slot || 'gallery', asked: m.section && !/^(Let us decide|Somewhere else)$/.test(m.section) }));
  const stock = brief.stock.filter(n => PHOTOS[n]).map(n => ({ ref: stockRef(n), name: n, alt: PHOTOS[n][0], w: PHOTOS[n][1], h: PHOTOS[n][2] }));
  const google = brief.googlePhotos ? Array.from({ length: 10 }, (_, i) => ({ ref: 'g:' + i, google: i, alt: '' })) : [];
  return { own, stock, google, all: [...own, ...google, ...stock] };
}
export function placePhotos(brief, spec, edit = {}) {
  const { own, stock, google, all } = photoPool(brief, spec), out = {}, used = new Set();
  const put = (slot, p) => { if (p && !out[slot]) { out[slot] = p; used.add(p.ref); } };
  for (const [slot, ref] of Object.entries(edit.photos || {})) if (SLOTS.includes(slot)) put(slot, all.find(p => p.ref === ref));
  const free = f => own.filter(p => !used.has(p.ref) && f(p)).sort((a, b) => !!b.asked - !!a.asked);
  put('hero', free(p => p.slot === 'hero')[0]); if (!own.some(p => !p.video) && !google.length) put('hero', stock.find(p => p.name === spec.top)); put('about', free(p => p.slot === 'about')[0]);
  // Services: the photo the AI matched to each one, then photos the owner sent for that section. One alone goes beside the list (s2).
  const items = spec.services.items.map((x, i) => ({ k: x.k ?? i, photo: x.photo })).filter(x => !(edit.off || []).includes(x.k)), max = PICTURED[spec.design], shown = () => items.filter(x => out['v' + x.k]).length;
  const match = f => { for (const x of items) if (x.photo && f(x.photo) && !out['v' + x.k] && shown() < max) { const p = all.find(p => p.ref === (/^own:/.test(x.photo) ? x.photo : stockRef(x.photo))); if (p && !used.has(p.ref) && !(p.asked && p.slot !== 'services') && p.name !== (spec.top || stock[0].name)) put('v' + x.k, p); } };
  match(x => /^own:/.test(x)); for (const x of items) if (shown() < max && !out['v' + x.k]) put('v' + x.k, free(p => p.slot === 'services')[0]);
  if (!brief.ownOnly) match(x => !/^own:/.test(x));
  if (shown() === 1 && !items.some(x => edit.photos?.['v' + x.k])) { const k = 'v' + items.find(x => out['v' + x.k]).k; if (!out.s2) { out.s2 = out[k]; delete out[k]; } }
  const needs = ['hero', 'about', ...NEEDS[spec.design], ...(shown() ? [] : ['s2'])];
  // "Only my photos": the top and the sections come first, then the gallery. Spots left over go away instead of getting stock.
  if (brief.ownOnly) for (const s of needs) if (!out[s]) put(s, free(p => !p.video)[0] || (s === 'hero' ? free(() => true)[0] : null));
  for (let i = 0; i < 6; i++) put('g' + i, free(() => true)[0]);
  // no photo was meant for the top: a good gallery shot beats a stranger's stock photo
  if (!out.hero) { const g = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].find(k => out[k] && !out[k].video && out[k].ref.startsWith('own:')); if (g) { out.hero = out[g]; delete out[g]; } }
  const left = () => stock.find(p => !used.has(p.ref));
  // Every photo was asked for elsewhere: use one of them at the top as well.
  if (brief.ownOnly) put('hero', own.find(p => !p.video) || own[0]);
  else for (const s of needs) if (!out[s]) put(s, (s === 'about' && !used.has(stock[1]?.ref) && stock[1]) || left() || (s === 'how' ? null : stock[SLOTS.indexOf(s) % stock.length]));
  const g = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].map(k => out[k]).filter(Boolean);
  // The home page gallery never repeats a photo; the Gallery page may, because it has to show something.
  if (g.length < 3 && !brief.ownOnly) { for (const p of stock) if (g.length < 5 && !g.includes(p) && !used.has(p.ref)) g.push(p); }
  out.full = g.length >= 3 || (brief.ownOnly && g.length) ? g : [...g, ...stock.filter(p => !g.includes(p))].slice(0, 5);
  out.gallery = g;
  return out;
}

/* ---------- pages ---------- */
export function context({ brief, spec, edit = {}, base = '', owner = false, live = false, google = false }) {
  const s = applyEdit(spec, edit, brief), colors = palette(s);
  return { brief, s, raw: spec, edit, base, owner, live, google: google && !!brief.placeId, colors, photos: placePhotos(brief, { ...spec, design: s.design, top: s.top }, edit), phone: edit.phone || brief.phone };
}
const href = (c, page) => `${c.base}/${pageSlug(page)}`;
// Menu links as [label, address]. A one-page preview links to its own sections.
const nav = c => c.brief.pages.length > 1 ? c.brief.pages.slice(1).map(p => [p, href(c, p)]) : [[c.brief.menu ? 'Menu' : 'Services', '#p-services'], ['How it works', '#p-steps'], ['About', '#p-about'], ['Contact', '#p-contact']];
const src = (c, p, w) => p.key ? `${c.base}/media/${encodeURIComponent(p.ref.slice(4))}?w=${w}` : `${c.base}/_a/stock/${p.name}${w <= 720 ? '-s' : ''}.webp`;
function pic(c, slot, { sizes = '100vw', cls = '', eager = false } = {}) {
  const p = typeof slot === 'object' ? slot.p : c.photos[slot], id = typeof slot === 'object' ? slot.id : slot;
  if (!p) return '';
  const mark = c.owner && id ? ` data-photo="${id}"` : '';
  // Google photos arrive in the browser; the stock photo is only there in case Google has none.
  // (Photos next to a named service stay as they are: we can't know what a Google photo shows.)
  if (c.google && c.brief.googlePhotos && !p.key && !/^v\d$/.test(id || '') && !(p.name && Object.values(c.edit.photos || {}).includes(p.ref))) { const f = p.name ? p : { name: c.brief.stock[0], alt: '' }; return `<figure class="ph ${cls}"${mark} data-g data-slot="${id}"${p.google !== undefined ? ` data-gi="${p.google}"` : ''}><img data-s="${src(c, f, 1600)}" alt="${esc(f.alt)}"></figure>`; }
  if (p.google !== undefined) return pic({ ...c, google: false }, { p: photoPool(c.brief, c.raw).stock[0], id }, { sizes, cls, eager });
  if (p.video) return `<figure class="ph ${cls}"${mark}><video src="${src(c, p, 0)}" muted loop playsinline autoplay preload="metadata" aria-label="${esc(p.alt)}"></video></figure>`;
  return `<figure class="ph ${cls}"${mark}><img src="${src(c, p, 1600)}" srcset="${src(c, p, 720)} ${p.w ? Math.min(720, Math.round(p.w * Math.min(1, 1080 / p.h))) : 720}w, ${src(c, p, 1600)} ${Math.min(1600, p.w || 1600)}w" sizes="${sizes}" alt="${esc(p.alt)}"${p.w ? ` width="${p.w}" height="${p.h}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}
// Text the owner can tap and rewrite in the preview.
const t = (c, path, tag = 'span', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''}${c.owner ? ` data-text="${path}"` : ''}>${esc(getPath(c.s, path))}</${tag}>`;
// Without a phone number the call spots stay out, or fill in live from Google when the business was picked there.
const call = (c, cls = 'btn') => c.phone ? `<a class="${cls}" href="tel:${tel(c.phone)}">${icon('phone')}${phoneText(c.phone)}</a>` : c.google ? `<a class="${cls}" data-gphone hidden>${icon('phone')}<span></span></a>` : '';
const contactPage = c => c.brief.pages.find(p => p === 'Booking') || (c.brief.pages.includes('Contact') ? 'Contact' : null);
const ctaBtn = (c, cls = 'btn') => { const to = contactPage(c), dial = !!c.phone && (/\bcall\b/i.test(c.s.cta) || !to); return `<a class="${cls}" href="${dial ? 'tel:' + tel(c.phone) : to ? href(c, to) : '#p-contact'}"${c.owner ? ' data-text="cta"' : ''}>${esc(c.s.cta)}</a>`; };

function brandMark(c) {
  const plate = c.brief.logoKey && (c.brief.logo?.plate || '#ffffff');
  return `<a class="mark${plate ? ' logo' : ''}${!c.brief.logoKey && c.brief.business.length > 26 ? ' long' : ''}" ${plate ? ` style="--plate:${plate}"` : ''} href="${c.base}/">${c.brief.logoKey ? `<img src="${c.base}/media/logo?w=480" alt="${esc(c.brief.business)}">` : esc(c.brief.business)}</a>`;
}
export function head(c, page) {
  const links = nav(c).map(([p, to]) => `<a href="${to}"${p === page ? ' aria-current="page"' : ''}>${esc(p)}</a>`).join('');
  const many = c.brief.pages.length > 6 || c.brief.pages.join('').length + Math.min(26, c.brief.business.length) > 66;
  return `<header class="top${many ? ' many' : ''}"><div class="wrap">${brandMark(c)}<nav class="links" aria-label="Main">${links}</nav>${call(c, 'btn small')}
${links ? `<details class="fold"><summary aria-label="Menu">${icon('menu')}</summary><nav aria-label="Main">${links}</nav></details>` : ''}</div></header>`;
}
export function foot(c) {
  const b = c.brief, li = (to, x) => `<li><a href="${to}">${esc(x)}</a></li>`, to = nav(c)[0]?.[1] || '#p-contact';
  return `<footer class="foot"><div class="wrap"><div class="fmain"><b class="fname">${esc(b.business)}</b><p>${esc(b.trade)}${b.city ? ` in ${esc(b.city)}` : ''}</p>${call(c, 'plain')}</div>
<nav aria-label="Footer"><b>Pages</b><ul>${[['Home', `${c.base}/`], ...nav(c)].map(([p, to]) => li(to, p)).join('')}</ul></nav><div><b>${b.menu ? 'Menu' : 'Services'}</b><ul>${c.s.services.items.slice(0, 6).map(x => li(to, x.name)).join('')}</ul></div>
<small>© ${new Date().getFullYear()} ${esc(b.business)}</small></div></footer>`;
}

const HERO = {
  corner: c => `<div class="panel"><div>${t(c, 'headline', 'h1')}${t(c, 'intro', 'p', 'lead')}<div class="acts">${ctaBtn(c)}${more(c)}</div></div></div>${pic(c, 'hero', { sizes: '(min-width:860px) 58vw, 100vw', eager: true })}`,
  crew: c => `${pic(c, 'hero', { eager: true })}<div class="wrap">${t(c, 'headline', 'h1')}<div class="panel">${t(c, 'intro', 'p', 'lead')}<div class="acts">${ctaBtn(c)}${more(c)}</div></div></div>`,
  studio: c => `<div class="wrap">${t(c, 'headline', 'h1')}<div class="side">${t(c, 'intro', 'p', 'lead')}<div class="acts">${ctaBtn(c)}${more(c)}</div></div></div><div class="strip">${pic(c, 's1', { sizes: '30vw', eager: true })}${pic(c, 'hero', { sizes: '55vw', eager: true })}${pic(c, 's0', { sizes: '30vw', eager: true })}</div>`,
  linen: c => `<div class="wrap"><div class="words">${t(c, 'headline', 'h1')}${t(c, 'intro', 'p', 'lead')}<div class="acts">${ctaBtn(c)}${more(c)}</div></div><div class="pair">${pic(c, 'hero', { sizes: '(min-width:860px) 42vw, 90vw', cls: 'big', eager: true })}${pic(c, 's0', { sizes: '24vw', cls: 'little', eager: true })}</div></div>`,
  frame: c => `<div class="wrap"><div class="words">${t(c, 'headline', 'h1')}${t(c, 'intro', 'p', 'lead')}<div class="acts">${ctaBtn(c)}${more(c)}</div></div></div><div class="wall">${pic(c, 'hero', { sizes: '66vw', eager: true })}${pic(c, 's0', { sizes: '33vw', eager: true })}${pic(c, 's1', { sizes: '33vw', eager: true })}</div>`,
  sunny: c => `<div class="wrap"><div class="block"><div class="words">${t(c, 'headline', 'h1')}${t(c, 'intro', 'p', 'lead')}<div class="acts">${ctaBtn(c)}${more(c)}</div></div>${pic(c, 'hero', { sizes: '(min-width:860px) 50vw, 90vw', eager: true })}</div></div>`,
};
const more = c => { const to = nav(c).find(([p]) => p === 'Menu' || p === 'Services')?.[1]; return to ? `<a class="btn quiet" href="${to}">${c.brief.menu ? 'See the menu' : 'See our services'}</a>` : ''; };
export const hero = c => `<section class="hero" id="p-hero" style="--lw:${Math.max(6, ...c.s.headline.split(/\s+/).map(w => w.length))}">${HERO[c.s.design](c)}</section>`;

// Item text is only editable when the row maps back to the spec (owner-added rows have no text yet).
const word = (c, x, tag, f) => x[f] ? `<${tag}${c.owner && x.k !== undefined ? ` data-text="services.items.${x.k}.${f}"` : ''}>${esc(x[f])}</${tag}>` : '';
const words = (c, x) => word(c, x, 'h3', 'name') + word(c, x, 'p', 'text');
const list = (c, items, cls) => items.length ? `<ul class="${cls} n${items.length}">${items.map(x => `<li>${words(c, x)}</li>`).join('')}</ul>` : '';
// A service with its own photo. `sizes` says how wide it gets on a computer.
const shot = (c, x, w) => `<li>${pic(c, 'v' + x.k, { sizes: `(min-width:860px) ${w}vw, 92vw` })}<div>${words(c, x)}</div></li>`;
const split = c => { const has = x => x.k !== undefined && c.photos['v' + x.k]; return [c.s.services.items.filter(has), c.s.services.items.filter(x => !has(x))]; };
const bar = c => `<div class="bar">${t(c, 'services.title', 'h2')}${ctaBtn(c)}</div>`;
// Each design shows services with photos its own way. Without matching photos the list stands beside one general photo.
const beside = cls => (c, all) => `<div class="wrap split beside"><div class="stick">${t(c, 'services.title', 'h2')}${pic(c, 's2', { sizes: '(min-width:860px) 38vw, 90vw' })}</div>${list(c, all, cls)}</div>`;
const SERVICES = {
  corner: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 30)).join('')}</ul>${list(c, b, 'menu')}</div>`,
  crew: (c, a, b) => `<div class="wrap">${bar(c)}</div><ul class="shots n${a.length}">${a.map(x => shot(c, x, 34)).join('')}</ul>${b.length ? `<div class="wrap">${list(c, b, 'lines')}</div>` : ''}`,
  studio: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}" tabindex="0">${a.map(x => shot(c, x, 25)).join('')}</ul>${list(c, b, 'lines two')}</div>`,
  linen: (c, a, b) => `<div class="wrap">${t(c, 'services.title', 'h2')}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 45)).join('')}</ul>${list(c, b, 'airy')}</div>`,
  frame: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 50)).join('')}</ul>${list(c, b, 'table')}</div>`,
  sunny: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 30)).join('')}</ul>${list(c, b, 'tiles')}</div>`,
};
const LIST = { corner: 'menu', crew: 'lines', studio: 'lines', linen: 'airy', frame: 'table', sunny: 'tiles' };
export const services = c => { const [a, b] = split(c); return `<section class="services${a.length ? ' pictured' : ''}" id="p-services">${a.length ? SERVICES[c.s.design](c, a, b) : beside(LIST[c.s.design])(c, b)}</section>`; };
// Short things the owner told us, in their words. Nothing to show means no strip.
export const facts = c => c.s.facts.length < 2 ? '<section id="p-facts" hidden></section>' : `<section class="facts" id="p-facts"><ul class="wrap">${c.s.facts.map((_, i) => `<li>${icon('check')}${t(c, `facts.${i}`)}</li>`).join('')}</ul></section>`;
export const steps = c => !c.s.steps.items.length ? '<section id="p-steps" hidden></section>' : `<section class="steps${c.photos.how ? ' photo' : ''}" id="p-steps">${pic(c, 'how', { sizes: '(min-width:860px) 50vw, 100vw' })}<div class="wrap">${t(c, 'steps.title', 'h2')}<ol>${c.s.steps.items.map((_, i) => `<li><b class="num" aria-hidden="true">${i + 1}</b><div>${t(c, `steps.items.${i}.name`, 'h3')}${t(c, `steps.items.${i}.text`, 'p')}</div></li>`).join('')}</ol></div></section>`;
export const tips = c => !c.s.tips.items.length ? '<section id="p-tips" hidden></section>' : `<section class="tips" id="p-tips"><div class="wrap">${t(c, 'tips.title', 'h2')}<div class="qa n${c.s.tips.items.length}">${c.s.tips.items.map((_, i) => `<div>${t(c, `tips.items.${i}.q`, 'h3')}${t(c, `tips.items.${i}.a`, 'p')}</div>`).join('')}</div></div></section>`;
// The map: real towns at their real distance and direction, drawn with their site's own colors. No outside map service.
export const area = c => { const n = c.brief.near; if (!n || !c.s.area.title) return '<section id="p-area" hidden></section>';
  const at = (x, y) => `left:calc(50% + ${(x * 46).toFixed(1)}cqmin);top:calc(50% + ${(y * 46).toFixed(1)}cqmin)`, rings = []; for (let m = n.ring; m <= n.r * 1.7; m += n.ring) rings.push(m);
  return `<section class="area" id="p-area"><div class="wrap split"><div class="words">${t(c, 'area.title', 'h2')}${t(c, 'area.text', 'p')}<div class="acts">${ctaBtn(c)}${call(c, 'btn quiet')}</div></div><div class="map" role="img" aria-label="Map of the area around ${esc(n.city)}">${rings.map((m, i) => `<i class="ring" style="width:${(m / n.r * 92).toFixed(1)}cqmin">${i < 2 ? `<small>${m} miles</small>` : ''}</i>`).join('')}${n.pts.map(p => `<span class="pt${p.left ? ' l' : ''}" style="${at(p.x, p.y)}">${esc(p.n)}</span>`).join('')}<b class="home">${icon('pin')}${esc(n.city)}</b></div></div></section>`; };
export const about = c => `<section class="about" id="p-about"><div class="wrap split">${pic(c, 'about', { sizes: '(min-width:860px) 45vw, 90vw' })}<div class="words">${t(c, 'about.title', 'h2')}${t(c, 'about.text', 'p')}<div class="acts">${call(c) || ctaBtn(c)}</div></div></div></section>`;
export const gallery = (c, full) => { const g = full ? c.photos.full : c.photos.gallery; return g.length < (c.brief.ownOnly ? 1 : 3) && !full ? '<section id="p-gallery" hidden></section>' : `<section class="gallery" id="p-gallery"><div class="wrap"><div class="mosaic m${g.length}">${g.map((p, i) => pic(c, { p, id: 'g' + i }, { sizes: '(min-width:860px) 40vw, 90vw' })).join('')}</div></div></section>`; };
// Picking a service is one tap; the message box stays for everything else.
const form = (c, booking) => `<form class="ask" data-demo><fieldset class="wide"><legend>What can we help with?</legend>${[...c.s.services.items.slice(0, 6).map(x => x.name), 'Something else'].map(n => `<label class="pick"><input type="radio" name="for" value="${esc(n)}"><span>${esc(n)}</span></label>`).join('')}</fieldset><label>Name<input name="name" autocomplete="name" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" required></label>${booking ? '<label class="wide">Day and time that works for you<input name="when"></label>' : ''}<label class="wide">Tell us more<textarea name="msg" rows="3" required></textarea></label><button class="btn">Send</button><p class="wide note" role="status" hidden>This is a preview, so nothing was sent. On the finished site this message goes straight to the owner.</p></form>`;
export const contact = (c, { booking = false } = {}) => `<section class="contact" id="p-contact"><div class="wrap split"><div class="words">${t(c, 'contact.title', 'h2')}${t(c, 'contact.text', 'p')}<p class="big">${call(c, 'plain')}</p>${c.brief.city ? `<p class="where">${icon('pin')}${esc(c.brief.city)}</p>` : ''}</div>${form(c, booking)}</div></section>`;
const google = c => c.google && !c.edit.hideGoogle ? '<section class="google" data-google hidden></section>' : '';
const title = (c, h, p) => `<section class="ptitle"><div class="wrap">${h}${p || ''}</div></section>`;

// The home page runs in a different order in each design.
const PARTS = { facts: c => facts(c), services: c => services(c), steps: c => steps(c), about: c => about(c), gallery: c => gallery(c), google: c => google(c), area: c => area(c), tips: c => tips(c) };
export const ORDER = {
  corner: ['facts', 'services', 'about', 'steps', 'gallery', 'google', 'area', 'tips'],
  crew: ['facts', 'services', 'steps', 'about', 'gallery', 'google', 'area', 'tips'],
  studio: ['facts', 'about', 'services', 'steps', 'gallery', 'google', 'tips', 'area'],
  linen: ['facts', 'services', 'steps', 'google', 'about', 'gallery', 'tips', 'area'],
  frame: ['facts', 'about', 'services', 'gallery', 'steps', 'google', 'area', 'tips'],
  sunny: ['facts', 'services', 'steps', 'about', 'gallery', 'google', 'area', 'tips'],
};
const plain = (tag, s) => `<${tag}>${esc(s)}</${tag}>`;
const PAGES = {
  Home: c => hero(c) + ORDER[c.s.design].map(k => PARTS[k](c)).join('') + contact(c),
  Services: c => services(c) + steps(c) + tips(c) + contact(c), Menu: c => services(c) + gallery(c) + contact(c),
  About: c => about(c) + gallery(c) + area(c) + contact(c),
  Gallery: c => title(c, plain('h1', 'Gallery')) + gallery(c, true) + contact(c),
  Contact: c => contact(c), Booking: c => contact(c, { booking: true }),
  Reviews: c => title(c, plain('h1', 'Reviews'), c.google ? '' : plain('p', 'Your real customer reviews go here. We never make them up, so this page stays empty until you connect them.')) + google(c) + contact(c),
  'Where we are': c => title(c, plain('h1', 'Where we are'), `<p>${c.brief.city ? `${esc(c.brief.business)} is in ${esc(c.brief.city)}. <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.brief.business + ' ' + c.brief.city)}" rel="noopener" target="_blank">Open in Google Maps</a>` : 'Your address and map go here.'}</p>`) + google(c) + contact(c),
};
function custom(c, page) {
  const i = c.s.pages.findIndex(p => p.name === page), p = c.s.pages[i]; if (!p) return null;
  return title(c, t(c, `pages.${i}.title`, 'h1'), t(c, `pages.${i}.intro`, 'p')) + (p.blocks.length ? `<section class="blocks"><div class="wrap split">${pic(c, 'about', { sizes: '(min-width:860px) 40vw, 90vw' })}<div>${p.blocks.map((_, j) => `<div class="blk">${t(c, `pages.${i}.blocks.${j}.title`, 'h2')}${t(c, `pages.${i}.blocks.${j}.text`, 'p')}</div>`).join('')}</div></div></section>` : '') + contact(c);
}
export const findPage = (brief, path) => brief.pages.find(p => pageSlug(p) === path.replace(/^\/|\/$/g, ''));

// Sections whose photo spot is empty (only happens with "only my photos") close the gap.
const FEW_CSS = `.mosaic.m1 .ph.ph{grid-column:1/-1}.strip .ph:only-child{flex-basis:100%}.wall .ph:only-child{grid-column:1/-1!important}.beside .stick:not(:has(.ph)){position:static}
@media(min-width:860px){.mosaic.m2 .ph.ph.ph{grid-column:span 6;height:28rem}.wall .ph:nth-child(2):last-child{grid-row:1/-1}.about .split:not(:has(.ph)) .words{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:2rem clamp(2.5rem,6vw,5.5rem);align-items:start}.d-crew .about .split:not(:has(.ph)) .words{padding-inline:max(3rem,calc((100vw - 78rem)/2))}}`;
export const themeCss = c => `:root{${cssVars(c.colors)};color-scheme:${c.s.dark ? 'dark' : 'light'}}${BASE_CSS}${DESIGNS[c.s.design].css}${fontCss(c.s)}${c.brief.ownOnly ? FEW_CSS : ''}${c.google ? GOOGLE_CSS : ''}`.replaceAll('/_a/', `${c.base}/_a/`);
export function renderPage(c, page, { body, extra = '' } = {}) {
  let inner = body ?? (PAGES[page] ? PAGES[page](c) : custom(c, page));
  // One h1 per page: sections that lead an inner page get their h2 promoted.
  if (!/<h1/.test(inner)) inner = inner.replace(/<h2([\s\S]*?)<\/h2>/, '<h1 class="h2"$1</h1>').replace('class="h2" class="', 'class="h2 ');
  const ttl = page === 'Home' ? `${c.brief.business}${c.brief.city ? ` | ${c.brief.trade} in ${c.brief.city}` : ''}` : `${page} | ${c.brief.business}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(ttl)}</title><meta name="description" content="${esc(c.s.description)}"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="${c.colors.bg}"><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${c.colors.accent}"/><text x="16" y="23" font-size="20" font-family="Arial" font-weight="700" text-anchor="middle" fill="${c.colors.onAccent}">${esc(c.brief.business[0].toUpperCase())}</text></svg>`)}">
<style id="theme">${themeCss(c)}</style></head><body class="d-${c.s.design}${page === 'Home' ? '' : ' inner'}"><div class="preview"><span>Home page preview by ClickCreateGrow<i>. Your other pages come when you sign up.</i></span>${c.owner ? '<button type="button" data-want-bar>I want this one</button>' : ''}</div><div id="site">${head(c, page)}<main>${inner}</main>${foot(c)}</div>
<script>document.addEventListener('submit',function(e){var f=e.target.closest('[data-demo]');if(!f)return;e.preventDefault();var n=f.querySelector('.note');n.hidden=false});document.addEventListener('click',function(e){var d=document.querySelector('.fold[open]');if(d&&(!d.contains(e.target)||e.target.closest('a')))d.open=false})</script>${c.google ? googleScript(c.base, c.live && c.brief.googlePhotos ? 6 : 0) : ''}${extra}</body></html>`;
}
