// Turns a brief + spec + the owner's changes into finished pages. Six designs share this file;
// each has its own page openings and service layouts here and its own look in designs.js.
import { item, priceText, dollars, buildPrice } from './prices.js';
import { PHOTOS, FOCUS, LOW } from './stock-photos.js';
import { palette, cssVars } from './color.js';
import { BASE_CSS, innerCss } from './designs.js';
import { kitCss, dressed, ground } from './kits.js';
import { fontCss } from './fonts.js';
import { pageSlug, slugify } from './brief.js';
import { MARK } from './pages.js';
import { getPath, setPath } from './spec.js';
import { GOOGLE_CSS, googleScript } from './google.js';
import { sitePages, listName, walkIn, pageKind } from './trades.js';
import { icon, iconFor, factIcon, tradeIcon, splitName } from './icons.js';
import { PART_JS, openForm } from './parts.js';
import * as show from './show.js';
import * as film from './film.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const digits = s => String(s || '').replace(/\D/g, '');
const tel = p => { const d = digits(p); return d.length === 10 ? '+1' + d : '+' + d; };
export const phoneText = p => { const d = digits(p).replace(/^1(?=\d{10}$)/, ''); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : String(p); };

/* ---------- changes made to the AI's spec after the customer asked for them ---------- */
export function applyEdit(spec, edit = {}) {
  const s = structuredClone(spec); Object.assign(s, s.look || s.looks?.[edit.pick || 0]); delete s.look; delete s.looks; // looks: previews made before 2026-12-29
  for (const [p, v] of Object.entries(edit.text || {})) if (typeof getPath(spec, p) === 'string' && String(v).trim()) setPath(s, p, String(v));
  s.services.items = s.services.items.map((x, k) => ({ ...x, k })).filter(x => !(edit.off || []).includes(x.k)); // k: its place in the AI's list
  for (const n of edit.added || []) s.services.items.push({ name: n, text: '' });
  return s;
}

/* ---------- photos: the owner's first, in the place they asked for; free stock only fills gaps ---------- */
// Extra photos the first screen shows, and one beside the steps when that layout has a place for it.
const needsOf = (kits, b, form) => film.FILM.hero.includes(kits.hero) ? film.filmNeeds(kits).filter(s => !(s === 'bg' && walkIn(b)) && !(s === 's0' && form && kits.hero === 'cut')) : show.SHOW.hero.includes(kits.hero) ? [...(kits.hero === 'half' ? ['s0'] : []), ...(kits.contact === 'photo' ? ['s1'] : []), ...(kits.about === 'pairup' ? ['how'] : [])] : [...({ studio: ['s0', 's1'], frame: ['s0', 's1'], stack: ['s0'] }[kits.hero] || []), ...(kits.steps === 'frame' || walkIn(b) ? [] : ['how'])];
const PICTURED = { corner: 3, crew: 6, studio: 4, linen: 3, frame: 4, sunny: 6, rows: 6, checks: 0, tabs: 6, zig: 3, wall: 6, pick: 6, rail: 6 }; // how many services can show their own photo
const SLOTS = ['hero', 'about', 's0', 's1', 's2', 'how', 'v0', 'v1', 'v2', 'v3', 'v4', 'v5', 'g0', 'g1', 'g2', 'g3', 'g4', 'g5', 'end', 'bg'];
export const stockRef = n => 'stock:' + n;
export function photoPool(brief, spec) {
  const alts = Object.fromEntries((spec.photos || []).map(p => [p.n, p]));
  const own = brief.media.map((m, n) => ({ ref: 'own:' + n, key: m.key, video: m.type.startsWith('video/'), alt: alts[n]?.alt || m.note || `${brief.business} photo ${n + 1}`,
    slot: ({ 'Top of the home page': 'hero', Gallery: 'gallery', About: 'about', Services: 'services', Reviews: 'gallery' })[m.section] || alts[n]?.slot || 'gallery', asked: m.section && !/^(Let us decide|Somewhere else)$/.test(m.section) }));
  const stock = (spec.stock || brief.stock).filter(n => PHOTOS[n]).map(n => ({ ref: stockRef(n), name: n, alt: PHOTOS[n][0], w: PHOTOS[n][1], h: PHOTOS[n][2] }));
  const google = brief.googlePhotos ? Array.from({ length: 10 }, (_, i) => ({ ref: 'g:' + i, google: i, alt: '' })) : [];
  return { own, stock, google, all: [...own, ...google, ...stock] };
}
export function placePhotos(brief, spec, edit = {}) {
  const { own, stock, google, all } = photoPool(brief, spec), { kits } = dressed(spec), out = {}, used = new Set();
  const put = (slot, p) => { if (p && !out[slot]) { out[slot] = p; used.add(p.ref); } };
  for (const [slot, ref] of Object.entries(edit.photos || {})) if (SLOTS.includes(slot)) put(slot, all.find(p => p.ref === ref));
  const free = f => own.filter(p => !used.has(p.ref) && f(p)).sort((a, b) => !!b.asked - !!a.asked);
  put('hero', free(p => p.slot === 'hero')[0]); if (!own.some(p => !p.video) && !google.length) put('hero', stock.find(p => p.name === spec.top)); put('about', free(p => p.slot === 'about')[0]);
  // Services: the photo the AI matched to each one, then photos the owner sent for that section. One alone goes beside the list (s2).
  const items = spec.services.items.map((x, i) => ({ k: x.k ?? i, photo: x.photo })).filter(x => !(edit.off || []).includes(x.k)), max = Math.min(spec.film && brief.menu ? 3 : PICTURED[kits.services], own.length + stock.length < 13 ? 4 : 6), shown = () => items.filter(x => out['v' + x.k]).length;
  const match = f => { for (const x of items) if (x.photo && f(x.photo) && !out['v' + x.k] && shown() < max) { const p = all.find(p => p.ref === (/^own:/.test(x.photo) ? x.photo : stockRef(x.photo))); if (p && !used.has(p.ref) && !(p.asked && p.slot !== 'services') && p.name !== (spec.top || stock[0]?.name)) put('v' + x.k, p); } };
  match(x => /^own:/.test(x)); for (const x of items) if (shown() < max && !out['v' + x.k]) put('v' + x.k, free(p => p.slot === 'services')[0]);
  if (!brief.ownOnly) match(x => !/^own:/.test(x));
  if (!spec.film && shown() === 1 && !items.some(x => edit.photos?.['v' + x.k])) { const k = 'v' + items.find(x => out['v' + x.k]).k; if (!out.s2) { out.s2 = out[k]; delete out[k]; } }
  const needs = ['hero', 'about', ...needsOf(kits, brief, spec.hero === 'form'), ...(shown() || spec.show ? [] : ['s2'])];
  // "Only my photos": the top and the sections come first, then the gallery. Spots left over go away instead of getting stock.
  if (brief.ownOnly) for (const s of needs) if (!out[s]) put(s, free(p => !p.video)[0] || (s === 'hero' ? free(() => true)[0] : null));
  for (let i = 0; i < 6; i++) put('g' + i, free(() => true)[0]);
  // no photo was meant for the top: a good gallery shot beats a stranger's stock photo
  if (!out.hero) { const g = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].find(k => out[k] && !out[k].video && out[k].ref.startsWith('own:')); if (g) { out.hero = out[g]; delete out[g]; } }
  const left = () => stock.find(p => !used.has(p.ref));
  // Every photo was asked for elsewhere: use one of them at the top as well.
  if (brief.ownOnly) put('hero', own.find(p => !p.video) || own[0]);
  // The new format: a tall photo beside the words, wide sharp ones for the big spots.
  if (!brief.ownOnly && spec.show) for (const s of needs) if (!out[s] && s !== 'hero') { const a = stock.filter(p => !used.has(p.ref)), tall = s === 'how' || s === 's0' || s === 's1' && kits.hero === 'trio' || (s === 'about' && !['lap', 'panel', 'big'].includes(kits.about)); put(s, a.find(p => (tall ? p.h > p.w : p.w >= 1400 && p.w > p.h)) || a[0]); }
  if (brief.ownOnly) { /* nothing from stock */ } else for (const s of needs) if (!out[s]) put(s, (s === 'about' && !used.has(stock[1]?.ref) && stock[1]) || left() || (s === 'how' || film.WIDE.includes(s) ? null : stock[SLOTS.indexOf(s) % stock.length]));
  const g = ['g0', 'g1', 'g2', 'g3', 'g4', 'g5'].map(k => out[k]).filter(Boolean);
  // The home page gallery never repeats a photo; the Gallery page may, because it has to show something.
  // and it shows different things: after one burger the next photo is something else, when there is something else.
  if (g.length < 3 && !brief.ownOnly) { const key = p => (p.alt.toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.replace(/s$/, '')).filter(w => !/^(with|from|above|behind|under|beside|into|over|dark|bright|wooden|white|black|small|large|table|board)$/.test(w)), seen = new Set(stock.filter(p => used.has(p.ref)).flatMap(key));
    for (let a = stock.filter(p => !g.includes(p) && !used.has(p.ref)); a.length && g.length < 5;) { const n = p => key(p).filter(w => seen.has(w)).length, p = a.reduce((x, y) => n(y) < n(x) ? y : x); g.push(p); key(p).forEach(w => seen.add(w)); a = a.filter(x => x !== p); } }
  out.full = g.length >= 3 || (brief.ownOnly && g.length) ? g : [...g, ...stock.filter(p => !g.includes(p))].slice(0, 5);
  out.gallery = g;
  return out;
}

/* ---------- pages ---------- */
export function context({ brief, spec, edit = {}, base = '', owner = false, live = false, google = false, bought = false }) {
  if (brief.typed && spec.site?.label) brief = { ...brief, trade: spec.site.label }; // what they typed, spelled the way it should read
  const s = applyEdit(spec, edit), colors = palette({ ...s, plate: brief.logo?.plate }); s.kits = dressed(s).kits; if (s.kits.gallery === 'pair' && brief.media.length) s.kits.gallery = 'frame'; // their own photos are never left out
  return { brief, s, raw: spec, edit, base, assets: base, owner, bought, live, google: google && !!brief.placeId, colors, photos: placePhotos(brief, { ...spec, design: s.design, kits: s.kits, top: s.top, show: s.show, film: s.film, hero: s.hero }, edit), phone: edit.phone || brief.phone };
}
export const href = (c, page) => `${c.base}/${pageSlug(page)}${c.final && page !== 'Home' ? '/' : ''}`;
// A spot on the home page, from any page of a finished site.
// The request form sits on the first screen in some looks, so a button that asks for it goes there.
export const home = (c, id) => id === 'p-contact' && c.s.show && show.asksUp(c) ? home(c, 'p-ask') : `${c.final && c.page !== 'Home' ? c.base + '/' : ''}#${id}`;
// Menu links as [label, address]. A one-page preview links to its own sections.
export const nav = c => c.brief.pages.length > 1 ? c.brief.pages.slice(1).map(p => [p, href(c, p)]) : [[listName(c.brief), '#p-services'], ...(walkIn(c.brief) || skips(c, 'steps') ? [] : [['How it works', '#p-steps']]), ['About', '#p-about'], ['Contact', '#p-contact']];
const src = (c, p, w) => p.key ? `${c.assets}/media/${encodeURIComponent(p.ref.slice(4))}?w=${w}` : `${c.assets}/_a/stock/${p.name}${w <= 720 ? '-s' : ''}.webp`;
export function pic(c, slot, { sizes = '100vw', cls = '', eager = false } = {}) {
  const p = typeof slot === 'object' ? slot.p : c.photos[slot], id = typeof slot === 'object' ? slot.id : slot;
  // No photo of ours fits this trade: the first screen gets the trade's own sign on a block of their color. A wrong photo is worse than none.
  if (!p) return id === 'hero' && !c.brief.ownOnly ? `<figure class="ph noph ${cls}">${icon(sign(c))}</figure>` : '';
  // Google photos arrive in the browser; the stock photo is only there in case Google has none.
  // (Photos next to a named service stay as they are: we can't know what a Google photo shows.)
  if (c.google && c.brief.googlePhotos && (p.name || c.brief.stock[0]) && !p.key && !/^v\d$/.test(id || '') && !(p.name && Object.values(c.edit.photos || {}).includes(p.ref))) { const f = p.name ? p : { name: c.brief.stock[0], alt: '' }; return `<figure class="ph ${cls}" data-g data-slot="${id}"${p.google !== undefined ? ` data-gi="${p.google}"` : ''}><img data-s="${src(c, f, 1600)}" alt="${esc(f.alt)}"></figure>`; }
  if (p.google !== undefined) return pic({ ...c, google: false }, { p: photoPool(c.brief, c.raw).stock[0], id }, { sizes, cls, eager });
  if (p.video) return `<figure class="ph ${cls}"><video src="${src(c, p, 0)}" muted loop playsinline autoplay preload="metadata" aria-label="${esc(p.alt)}"></video></figure>`;
  return `<figure class="ph ${cls}"><img src="${src(c, p, 1600)}" srcset="${src(c, p, 720)} ${p.w ? Math.min(720, Math.round(p.w * Math.min(1, 1080 / p.h))) : 720}w, ${src(c, p, 1600)} ${Math.min(1600, p.w || 1600)}w" sizes="${sizes}" alt="${esc(p.alt)}"${FOCUS[p.name] !== undefined ? ` style="object-position:${FOCUS[p.name]}% 50%"` : ''}${LOW.includes(p.name) ? ' data-low' : ''}${p.w ? ` width="${p.w}" height="${p.h}"` : ''} ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}
export const sign = c => (c.brief.typed && c.s.icon) || tradeIcon(c.brief.tradeKey, c.brief.trade) || c.s.icon || 'star';
export const t = (c, path, tag = 'span', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''}>${esc(getPath(c.s, path))}</${tag}>`;
// The end of the headline takes the brand color.
const h1 = c => { const w = c.s.headline.split(/\s+/), n = w.length < 4 ? 0 : w.at(-1).length + w.at(-2).length < 9 && w.length > 5 ? 3 : 2; return `<h1>${esc(w.slice(0, w.length - n).join(' '))}${n ? ` <em>${esc(w.slice(-n).join(' '))}</em>` : ''}</h1>`; };
// Without a phone number the call spots stay out, or fill in live from Google when the business was picked there.
export const call = (c, cls = 'btn') => c.phone ? `<a class="${cls}" href="tel:${tel(c.phone)}">${icon('phone')}${phoneText(c.phone)}</a>` : c.google ? `<a class="${cls}" data-gphone hidden>${icon('phone')}<span></span></a>` : '';
export const contactPage = c => c.brief.pages.find(p => p === 'Booking') || c.brief.pages.find(p => pageKind(p) === 'reach') || null;
// A button that says See the menu goes to the list of what they offer, not to the message form.
export const looks = c => /^(see|browse|view|explore)\b/i.test(c.s.cta);
export const ctaBtn = (c, cls = 'btn') => { const to = contactPage(c), dial = !!c.phone && !looks(c) && (/\bcall\b/i.test(c.s.cta) || (!to && !c.s.show)); return `<a class="${cls}" href="${looks(c) ? home(c, 'p-services') : dial ? 'tel:' + tel(c.phone) : to ? href(c, to) : home(c, 'p-contact')}">${esc(c.s.cta)}</a>`; };
// Where people are already looking at the offer, or next to that See button, the way forward is a message.
export const askBtn = (c, cls = 'btn') => looks(c) ? `<a class="${cls}" href="${contactPage(c) ? href(c, contactPage(c)) : home(c, 'p-contact')}">Send a message</a>` : ctaBtn(c, cls);

// Their logo, or a simple one we draw: a badge with the sign of the trade, and the name with its city or trade small under it.
export function brandMark(c) {
  const b = c.brief; if (b.logoKey) return `<a class="mark logo" style="--plate:${b.logo?.plate || '#ffffff'}" href="${c.base}/"><img src="${c.assets}/media/logo?w=480" alt="${esc(b.business)}"></a>`;
  const [a, z] = splitName(b.business, b.city), n = sign(c) === 'star' ? '' : sign(c);
  return `<a class="mark drawn${a.length > 22 ? ' long' : ''}" href="${c.base}/"><span class="badge" aria-hidden="true">${n ? icon(n) : esc(a[0].toUpperCase())}</span><span class="nm">${esc(a)}${z ? ` <small>${esc(z)}</small>` : ''}</span></a>`;
}
const k = (c, section) => ` k-${c.s.kits[section]}`;
// More tabs than fit in one row (half a row when the logo sits in the middle) go behind the menu button on every screen.
// room: how many letters fit. The new format leaves out the phone number first (tight), and only then the tabs.
export const tooMany = (b, names, half, room = 66) => (half && names.join('').length > 40) || names.length > 6 || names.join('').length + Math.min(26, b.business.length) > room;
const fits = (c, names) => ({ many: tooMany(c.brief, names, c.s.kits.top === 'linen', c.s.show ? 82 : 66), tight: !!c.s.show && tooMany(c.brief, names, false, 60) });
// The tabs in the menu. Before they sign up, the owner sees the pages they will get, with a lock. Everyone else gets links to the sections of this page.
// English and Spanish link to each other, page by page.
const langLink = (c, page) => { const f = c.final; if (!f?.es) return []; const at = page === 'Home' || !c.brief.pages.includes(page) ? '' : `${pageSlug(page)}/`; return [f.lang === 'es' ? `<a href="${c.base}/${at}" data-lang lang="en">English</a>` : `<a href="${c.base}/es/${at}" data-lang lang="es">Español</a>`]; };
export function menuTabs(c, page) {
  const locked = !c.final && (c.owner || c.live), tabs = locked ? sitePages(c.brief, c.s, c.edit?.tabs).map((p, i) => i ? `<button type="button" data-page="${i}">${esc(p.name)}${icon('lock')}</button>` : `<a href="${c.base}/" aria-current="page">${p.name}</a>`) : [...(c.s.show && !c.final ? [`<a href="${c.base}/" aria-current="page">Home</a>`] : []), ...nav(c).map(([p, to]) => `<a href="${to}"${p === page ? ' aria-current="page"' : ''}>${esc(p)}</a>`), ...langLink(c, page)];
  return { tabs, links: tabs.join(''), ...fits(c, locked ? sitePages(c.brief, c.s, c.edit?.tabs).map(p => p.name + '  ') : [...c.brief.pages, ...(c.final?.es ? ['Español', ...(c.final.lang === 'es' ? ['Más ancho'] : [])] : [])]) };
}
export function head(c, page) {
  if (c.s.show) return show.top(c, page);
  // A tab with the same words as the button beside it is left out of the row; the menu and the page list still have it.
  const { tabs, links, many } = menuTabs(c, page), main = ctaBtn(c, 'btn small'), dials = /href="tel:/.test(main);
  return `<header class="top${k(c, 'top')}${many ? ' many' : ''}"><div class="wrap">${brandMark(c)}<nav class="links" aria-label="Main">${tabs.filter(x => !x.toLowerCase().includes(`>${esc(c.s.cta).toLowerCase()}<`)).join('')}</nav><div class="go">${dials ? call(c, 'btn small') : call(c, 'plain tel') + main}</div>
${links ? `<details class="fold"><summary aria-label="Menu">${icon('menu')}</summary><nav aria-label="Main">${links}</nav></details>` : ''}</div></header>`;
}
export function foot(c) {
  if (c.s.show) return show.foot(c);
  const b = c.brief, li = (to, x) => `<li><a href="${to}">${esc(x)}</a></li>`, to = nav(c)[0]?.[1] || '#p-contact';
  return `<footer class="foot${k(c, 'foot')}"><div class="wrap"><div class="fmain">${brandMark(c)}<p>${esc(b.trade)}${b.city ? ` in ${esc(b.city)}` : ''}</p>${call(c, 'plain')}</div>
<nav aria-label="Footer"><b>Pages</b><ul>${[['Home', `${c.base}/`], ...nav(c)].map(([p, to]) => li(to, p)).join('')}</ul></nav><div><b>${listName(b)}</b><ul>${c.s.services.items.slice(0, 6).map(x => li(listPage(c) ? `${href(c, listPage(c))}#${slugify(x.name)}` : c.final ? home(c, 'p-services') : to, x.name)).join('')}</ul></div>
<small>© ${new Date().getFullYear()} ${esc(b.business)}</small></div></footer>`;
}

// Small cards on the first photo. Only things the owner told us: where they are, and a service people can ask about.
const chips = c => { const x = c.s.services.items.find(x => c.photos['v' + x.k]) || c.s.services.items[0]; return `${c.brief.city ? `<div class="chip where1">${icon('map-pin')}<span><b>${esc(c.brief.city.split(',')[0])}</b>${esc(c.brief.trade)}</span></div>` : ''}${x && !c.brief.menu ? `<a class="chip svc" href="${home(c, 'p-contact')}" data-for="${esc(x.name)}">${pic(c, 'v' + x.k, { sizes: '4rem', eager: true }) || icon(iconFor(x.name) || sign(c))}<span><b>${esc(x.name)}</b>Ask about this</span></a>` : ''}`; };
const acts = c => `<div class="acts">${ctaBtn(c)}${call(c, 'btn quiet') && !/href="tel:/.test(ctaBtn(c)) ? call(c, 'btn quiet') : looks(c) ? askBtn(c, 'btn quiet') : more(c)}</div>`;
// A short request form on the first screen, the way the big repair and hauling companies open.
export const short = c => `<form class="ask brief" ${openForm(c)}><b class="wide">What do you need?</b><label class="wide">Service<select name="for">${[...c.s.services.items.map(x => x.name), 'Something else'].map(n => `<option>${esc(n)}</option>`).join('')}</select></label><label>Name<input name="name" autocomplete="name" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" required></label><button class="btn wide">Send</button><p class="wide note" role="status" hidden>${NOTE(c)}</p></form>`;
export const NOTE = c => c.final?.send ? '' : c.final ? 'This is a review copy, so nothing was sent.' : 'This is a preview, so nothing was sent. On the finished site this message goes straight to the owner.';
const HERO = {
  corner: c => `<div class="panel"><div>${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div></div>${pic(c, 'hero', { sizes: '(min-width:860px) 58vw, 100vw', eager: true })}`,
  crew: c => c.s.hero === 'quote' && !c.brief.menu ? `${pic(c, 'hero', { eager: true })}<div class="wrap two"><div>${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div>${short(c)}</div>` : `${pic(c, 'hero', { eager: true })}<div class="wrap">${h1(c)}<div class="panel">${t(c, 'intro', 'p', 'lead')}${acts(c)}</div></div>`,
  studio: c => `<div class="wrap">${h1(c)}</div><div class="strip">${pic(c, 's1', { sizes: '32vw', eager: true })}${pic(c, 'hero', { sizes: '(min-width:860px) 52vw, 78vw', eager: true })}${pic(c, 's0', { sizes: '32vw', eager: true })}</div><div class="wrap side">${t(c, 'intro', 'p', 'lead')}${acts(c)}</div>`,
  linen: c => `<div class="wrap"><div class="words">${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div>${pic(c, 'hero', { sizes: '(min-width:860px) 62rem, 86vw', cls: 'arch', eager: true })}</div>`,
  frame: c => `<div class="wrap"><div class="words">${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div></div><div class="wall">${pic(c, 'hero', { sizes: '66vw', eager: true })}${pic(c, 's0', { sizes: '33vw', eager: true })}${pic(c, 's1', { sizes: '33vw', eager: true })}</div>`,
  sunny: c => `<div class="wrap ${c.s.hero === 'card' && c.photos.hero ? 'onphoto' : 'pair'}"><div class="words">${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div><div class="shotbox">${pic(c, 'hero', { sizes: '(min-width:860px) 50vw, 94vw', eager: true })}${chips(c)}</div></div>`,
};
Object.assign(HERO, {
  poster: c => `<div class="wrap"><div class="words">${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div>${pic(c, 'hero', { sizes: '(min-width:860px) 78rem, 94vw', eager: true })}</div>`,
  stack: c => `<div class="wrap"><div class="words">${h1(c)}${t(c, 'intro', 'p', 'lead')}${acts(c)}</div><div class="two2">${pic(c, 'hero', { sizes: '(min-width:860px) 40vw, 80vw', eager: true })}${pic(c, 's0', { sizes: '(min-width:860px) 24vw, 44vw', eager: true })}</div></div>`,
});
const more = c => { const to = nav(c).find(([p]) => /^(Menu|Services|(Services|Tires) & (prices|services))$/.test(p))?.[1]; return to ? `<a class="btn quiet" href="${to}">${c.brief.menu ? 'See the menu' : 'See our services'}</a>` : ''; };
export const hero = c => c.s.show ? show.hero(c) : `<section class="hero${k(c, 'hero')}" id="p-hero" style="--lw:${Math.max(6, ...c.s.headline.split(/\s+/).map(w => w.length))};--lc:${c.s.headline.length}">${HERO[c.s.kits.hero](c)}</section>`;

const word = (c, x, tag, f) => x[f] ? `<${tag}>${esc(x[f])}</${tag}>` : '';
const askFor = (c, x) => c.brief.menu ? '' : `<a class="askfor" href="${home(c, 'p-contact')}" data-for="${esc(x.name)}" aria-label="Ask about ${esc(x.name)}">Ask about this${icon('arrow-right')}</a>`;
export const listPage = c => c.final && (c.brief.pages.find(p => pageKind(p) === 'list' && !/^(prices|pricing|rates)$/i.test(p)) || c.brief.pages.find(p => pageKind(p) === 'list'));
export const words = (c, x, more = '') => (listPage(c) ? `<h3><a href="${href(c, listPage(c))}#${slugify(x.name)}">${esc(x.name)}</a></h3>` : word(c, x, 'h3', 'name')) + word(c, x, 'p', 'text') + more + askFor(c, x);
const list = (c, items, cls) => items.length ? `<ul class="${cls} n${items.length}">${items.map(x => `<li>${icon(iconFor(x.name) || sign(c), 'i sv')}<div>${words(c, x)}</div></li>`).join('')}</ul>` : '';
// A service with its own photo. `sizes` says how wide it gets on a computer.
const shot = (c, x, w) => `<li>${pic(c, 'v' + x.k, { sizes: `(min-width:860px) ${w}vw, 92vw` })}<div>${words(c, x)}</div></li>`;
const split = c => { const has = x => x.k !== undefined && c.photos['v' + x.k]; return [c.s.services.items.filter(has), c.s.services.items.filter(x => !has(x))]; };
export const bar = c => `<div class="bar">${t(c, 'services.title', 'h2')}${askBtn(c)}</div>`;
// Each design shows services with photos its own way. Without matching photos the list stands beside one general photo.
const beside = cls => (c, all) => `<div class="wrap split beside"><div class="stick">${t(c, 'services.title', 'h2')}${pic(c, 's2', { sizes: '(min-width:860px) 38vw, 90vw' })}</div>${list(c, all, cls)}</div>`;
const SERVICES = {
  corner: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 30)).join('')}</ul>${list(c, b, 'menu')}</div>`,
  crew: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 34)).join('')}</ul>${list(c, b, 'lines')}</div>`,
  studio: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}" tabindex="0">${a.map(x => shot(c, x, 25)).join('')}</ul>${list(c, b, 'lines two')}</div>`,
  linen: (c, a, b) => `<div class="wrap">${t(c, 'services.title', 'h2')}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 45)).join('')}</ul>${list(c, b, 'airy')}</div>`,
  frame: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 50)).join('')}</ul>${list(c, b, 'table')}</div>`,
  sunny: (c, a, b) => `<div class="wrap">${bar(c)}<ul class="shots n${a.length}">${a.map(x => shot(c, x, 30)).join('')}</ul>${list(c, b, 'tiles')}</div>`,
};
// One even list: a small square photo beside each service, or its icon.
SERVICES.rows = (c, a, b) => `<div class="wrap">${bar(c)}<ul class="rows n${a.length + b.length}">${[...a, ...b].map(x => `<li>${pic(c, 'v' + x.k, { sizes: '12rem' }) || icon(iconFor(x.name) || sign(c), 'i sv')}<div>${words(c, x)}</div></li>`).join('')}</ul></div>`;
const LIST = { rows: 'tiles', corner: 'menu', crew: 'lines', studio: 'lines', linen: 'airy', frame: 'table', sunny: 'tiles' };
export const services = c => { if (c.s.show) return show.services(c); const [a, b] = split(c); return `<section class="services${k(c, 'services')}${a.length ? ' pictured' : ''}" id="p-services">${a.length ? SERVICES[c.s.kits.services](c, a, b) : c.photos.s2 ? beside(LIST[c.s.kits.services])(c, b) : `<div class="wrap">${bar(c)}${list(c, b, 'cards')}</div>`}</section>`; };
// Short things the owner told us, in their words. Nothing to show means no strip.
export const facts = c => c.s.show ? show.facts(c) : c.s.facts.length < 2 ? '<section id="p-facts" hidden></section>' : `<section class="facts${k(c, 'facts')}${k(c, 'facts')}" id="p-facts"><ul class="wrap">${c.s.facts.map((_, i) => `<li>${icon(factIcon(c.s.facts[i]))}${t(c, `facts.${i}`)}</li>`).join('')}</ul></section>`;
export const steps = c => c.s.show ? show.steps(c) : !c.s.steps.items.length ? '<section id="p-steps" hidden></section>' : `<section class="steps${k(c, 'steps')}${c.photos.how ? ' photo' : ''}" id="p-steps">${pic(c, 'how', { sizes: '(min-width:860px) 50vw, 100vw' })}<div class="wrap">${t(c, 'steps.title', 'h2')}<ol>${c.s.steps.items.map((_, i) => `<li><b class="num" aria-hidden="true">${i + 1}</b><div>${t(c, `steps.items.${i}.name`, 'h3')}${t(c, `steps.items.${i}.text`, 'p')}</div></li>`).join('')}</ol></div></section>`;
export const tips = c => c.s.show ? show.tips(c) : !c.s.tips.items.length ? '<section id="p-tips" hidden></section>' : `<section class="tips${k(c, 'tips')}${k(c, 'tips')}" id="p-tips"><div class="wrap">${t(c, 'tips.title', 'h2')}<div class="qa n${c.s.tips.items.length}">${c.s.tips.items.map((_, i) => `<div>${t(c, `tips.items.${i}.q`, 'h3')}${t(c, `tips.items.${i}.a`, 'p')}</div>`).join('')}</div></div></section>`;
export const map = n => {
  const at = (x, y) => `left:calc(50% + ${(x * 46).toFixed(1)}cqmin);top:calc(50% + ${(y * 46).toFixed(1)}cqmin)`, rings = []; for (let m = n.ring; m <= n.r * 1.7; m += n.ring) rings.push(m);
  return `<div class="map" role="img" aria-label="Map of the area around ${esc(n.city)}">${rings.map((m, i) => `<i class="ring" style="width:${(m / n.r * 92).toFixed(1)}cqmin">${i < 2 ? `<small>${m} miles</small>` : ''}</i>`).join('')}${n.pts.map(p => `<span class="pt${p.left ? ' l' : ''}" style="${at(p.x, p.y)}">${esc(p.n)}</span>`).join('')}<b class="home">${icon('map-pin')}${esc(n.city)}</b></div>`; };
// The map: real towns at their real distance and direction, drawn with their site's own colors. No outside map service.
export const area = c => { if (c.s.show) return show.area(c); const n = c.brief.near; if (!n || skips(c, 'map') || !c.s.area.title || c.s.kits.area === 'none') return '<section id="p-area" hidden></section>';
  return `<section class="area${k(c, 'area')}${k(c, 'area')}" id="p-area"><div class="wrap split"><div class="words">${t(c, 'area.title', 'h2')}${t(c, 'area.text', 'p')}<div class="acts">${c.final && c.page === contactPage(c) ? '' : askBtn(c)}${/href="tel:/.test(askBtn(c)) ? '' : call(c, 'btn quiet')}</div></div>${map(n)}</div></section>`; };
export const about = c => c.s.show ? show.about(c) : `<section class="about${k(c, 'about')}${k(c, 'about')}" id="p-about"><div class="wrap split">${pic(c, 'about', { sizes: '(min-width:860px) 45vw, 90vw' })}<div class="words">${t(c, 'about.title', 'h2')}${t(c, 'about.text', 'p')}<div class="acts">${call(c) || askBtn(c)}</div></div></div></section>`;
export const gallery = (c, full) => { if (c.s.film && !full) return film.gallery(c); const all = full ? c.photos.full : c.photos.gallery, g = c.s.kits.gallery === 'pair' && !full && all.length > 2 ? all.slice(0, 2) : all; return all.length < (c.brief.ownOnly ? 1 : 3) && !full ? '<section id="p-gallery" hidden></section>' : `<section class="gallery${k(c, 'gallery')}${k(c, 'gallery')}" id="p-gallery"><div class="wrap"><div class="mosaic m${g.length}">${g.map((p, i) => pic(c, { p, id: 'g' + i }, { sizes: '(min-width:860px) 40vw, 90vw' })).join('')}</div></div></section>`; };
// Picking a service is one tap; the message box stays for everything else.
// What people pick on the form. Nobody writes to a restaurant about one dish.
const topics = c => c.brief.menu || (c.brief.typed && c.s.site?.pages?.some(p => p.name === 'Menu')) ? ['A table or a group', 'An order', 'Catering or a party', 'The menu or allergies'] : c.brief.tradeKey === 'Retail shop' ? ['A product', 'Sizes or stock', 'Hours and directions'] : c.s.services.items.slice(0, 6).map(x => x.name);
export const form = (c, booking) => `<form class="ask" ${openForm(c)}><fieldset class="wide"><legend>What can we help with?</legend>${[...topics(c), 'Something else'].map(n => `<label class="pick"><input type="radio" name="for" value="${esc(n)}"><span>${esc(n)}</span></label>`).join('')}</fieldset><label>Name<input name="name" autocomplete="name" required></label><label>Phone<input name="phone" type="tel" autocomplete="tel" required></label>${booking ? '<label class="wide">Day and time that works for you<input name="when"></label>' : ''}<label class="wide">Tell us more<textarea name="msg" rows="3" required></textarea></label>${c.final ? '<label class="trap" aria-hidden="true">Leave this empty<input name="company" tabindex="-1" autocomplete="off"></label>' : ''}<button class="btn">Send</button><p class="wide note" role="status" hidden>${NOTE(c)}</p></form>`;
export const contact = (c, { booking = false } = {}) => c.s.show ? show.contact(c, { booking }) : `<section class="contact${k(c, 'contact')}${k(c, 'contact')}" id="p-contact"><div class="wrap split"><div class="words">${t(c, 'contact.title', 'h2')}${t(c, 'contact.text', 'p')}<p class="big">${call(c, 'plain')}</p>${c.brief.city ? `<p class="where">${icon('map-pin')}${esc(c.brief.city)}</p>` : ''}</div>${form(c, booking)}</div></section>`;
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
// Trades typed by hand: the AI says whether steps and a map make sense for them.
export const skips = (c, k) => c.brief.typed && c.s.site?.[k] === false;
export const orderOf = c => (c.s.order || ORDER[c.s.design] || ORDER.sunny).filter(p => p !== 'steps' || !(walkIn(c.brief) || skips(c, 'steps')));
const plain = (tag, s) => `<${tag}>${esc(s)}</${tag}>`;
// Two plain sections in a row share one gap instead of stacking two.
const snug = (c, parts) => { let was = false; return parts.map(([k, h]) => { if (!h || /^<section[^>]*hidden/.test(h)) return h; const now = k !== 'google' && !ground(k, c.s.kits[k]), out = was && now ? h.replace('<section class="', '<section class="snug ') : h; was = now; return out; }).join(''); };
const PAGES = {
  Home: c => c.s.film ? hero(c) + film.extra(c, 'hero') + [...orderOf(c), 'contact'].map(k => k === 'contact' ? film.lost(c, orderOf(c)) + contact(c) : PARTS[k](c) + film.extra(c, k)).join('') : hero(c) + snug(c, [...orderOf(c), 'contact'].map(k => [k, k === 'contact' ? contact(c) : PARTS[k](c)])),
  Services: c => services(c) + steps(c) + tips(c) + contact(c), Menu: c => services(c) + gallery(c) + contact(c),
  About: c => about(c) + gallery(c) + area(c) + contact(c),
  Gallery: c => title(c, plain('h1', 'Gallery')) + gallery(c, true) + contact(c),
  Contact: c => contact(c), Booking: c => contact(c, { booking: true }),
  Reviews: c => title(c, plain('h1', 'Reviews'), c.google ? '' : plain('p', 'Your real customer reviews go here. We never make them up, so this page stays empty until you connect them.')) + google(c) + contact(c),
  'Where we are': c => title(c, plain('h1', 'Where we are'), `<p>${c.brief.city ? `${esc(c.brief.business)} is in ${esc(c.brief.city)}. <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.brief.business + ' ' + c.brief.city)}" rel="noopener" target="_blank">Open in Google Maps</a>` : 'Your address and map go here.'}</p>`) + google(c) + contact(c),
};
// Our own bar over a preview. Plain white with our mark, so it reads as ours and never as part of their site. The second line only shows
// to an owner whose business we did not find on Google.
const topBar = c => { const b = c.brief, mine = c.owner && !c.bought;
  return `<div class="preview">${MARK}<p><span>Preview built for <b>${esc(b.business)}</b></span>${mine ? `<i>${dollars(buildPrice({ price: c.price }))}<u> for your full website</u>, then ${priceText(item('web'))}<u> once it is live</u></i>` : c.bought ? '' : '<i>Made by ClickCreateGrow</i>'}</p>${c.owner ? `<div>${c.bought ? '' : '<a class="lite" href="#ccg-ask">Ask for changes</a>'}<a class="get" href="${c.base}${c.bought ? '/paid">What happens next' : '/buy">Get this website'}</a></div>` : ''}</div>${mine && !b.placeId && !b.listed ? `<div class="ongoogle">${icon('map-pin')}<p><b>Not on Google yet?</b> Help with your Google Business Profile is included.</p><button type="button" aria-label="Close" onclick="this.parentNode.remove()"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>` : ''}`; };

/* ---------- inner pages of a finished site ---------- */
// Photos the home page doesn't use yet come first, then the gallery ones. Photos that belong to one service come last.
function spare(c, n) {
  const { own, stock } = photoPool(c.brief, c.raw), on = Object.entries(c.photos).filter(([k]) => !['gallery', 'full', 'about'].includes(k)).sort(([a], [b]) => /^v/.test(a) - /^v/.test(b)).map(([, p]) => p), g = c.photos.gallery, used = new Set([...on, c.photos.about, ...g].filter(Boolean).map(p => p.ref));
  const all = [...new Map([...own.filter(p => !p.video), ...(c.brief.ownOnly ? [] : stock)].filter(p => !used.has(p.ref)).concat(g.filter(p => !p.video), on.filter(p => !p.video)).map(p => [p.ref, p])).values()];
  return all[n % (all.length || 1)];
}
const shotOf = (c, p, sizes, eager) => p ? pic(c, { p }, { sizes, eager }) : '';
// One strong button, and the other way to reach them beside it.
const twoWays = c => { const main = askBtn(c), msg = contactPage(c); return main + (/href="tel:/.test(main) ? (msg && c.page !== msg ? `<a class="btn quiet" href="${href(c, msg)}">Send a message</a>` : '') : call(c, 'btn quiet')); };
const opener = (c, x, p) => `<section class="open"><div class="wrap split"><div class="words"><h1>${esc(x.title)}</h1><p class="lead">${esc(x.intro)}</p><div class="acts">${twoWays(c)}</div></div>${shotOf(c, p, '(min-width:860px) 50vw, 100vw', true)}</div></section>`;
const band = c => `<section class="band"><div class="wrap"><div><h2>${esc(c.s.contact.title)}</h2><p>${esc(c.s.contact.text)}</p></div><div class="acts">${twoWays(c)}</div></div></section>`;
const ticks = a => a.length ? `<ul class="ticks">${a.map(x => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>` : '';
const prose = a => a.length ? `<section class="prose">${a.map(x => `<div class="wrap"><h2>${esc(x.title)}</h2><p>${esc(x.text)}</p></div>`).join('')}</section>` : '';
// The first part stands beside a photo, the rest reads as plain text.
const story = (c, a, p) => a.length && p ? `<section class="duo">${shotOf(c, p, '(min-width:860px) 50vw, 100vw')}<div class="words"><h2>${esc(a[0].title)}</h2><p>${esc(a[0].text)}</p></div></section>${prose(a.slice(1))}` : prose(a);
// What the owner charges, only when they gave it.
export const cost = x => x.price ? `&ensp;<span class="cost">${esc(x.price)}</span>` : '';
function listing(c) {
  const f = c.final.site.services, rows = c.s.services.items.map((x, i) => ({ ...x, more: f.items[i], id: slugify(x.name), p: x.k !== undefined && c.photos['v' + x.k] })), a = rows.filter(x => x.p), b = rows.filter(x => !x.p);
  const body = x => `<h2>${esc(x.name)}${cost(x)}</h2><p>${esc(x.more?.text || x.text)}</p>${ticks(x.more?.points || [])}`;
  return opener(c, f, spare(c, 0)) + `<section class="services"><div class="wrap"><nav class="jump" aria-label="${c.brief.menu ? 'On the menu' : 'Services'}">${[...a, ...b].map(x => `<a href="#${x.id}">${esc(x.name)}</a>`).join('')}</nav>${a.map(x => `<article class="deep" id="${x.id}">${shotOf(c, x.p, '(min-width:860px) 45vw, 92vw')}<div>${body(x)}</div></article>`).join('')}${b.length ? `<ul class="plainer n${b.length}">${b.map(x => `<li class="job" id="${x.id}">${body(x)}</li>`).join('')}</ul>` : ''}</div></section>` + (c.s.film ? film.priced(c) : '') + band(c);
}
const mapLink = (c, a) => `<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}" rel="noopener" target="_blank">${esc(a)}</a>`;
function reach(c, booking) {
  const o = c.final.order, x = c.final.site.contact, info = [o.address && `<li><b>Address</b>${mapLink(c, o.address)}</li>`, o.hours.length && `<li><b>Hours</b><ul>${o.hours.map(h => `<li>${esc(h)}</li>`).join('')}</ul></li>`, !o.address && c.brief.city && `<li><b>Where we are</b>${esc(c.brief.city)}</li>`].filter(Boolean).join('');
  return `<section class="contact${k(c, 'contact')}${k(c, 'contact')}" id="p-contact"><div class="wrap split"><div class="words"><h1 class="h2">${esc(x.title)}</h1><p>${esc(x.intro)}</p>${c.phone ? `<p class="big">${call(c, 'plain')}</p>` : ''}${info ? `<ul class="info">${info}</ul>` : ''}</div>${form(c, booking)}</div></section>` + area(c);
}
// Address and hours, in big plain letters.
const when = c => { const o = c.final.order; return !o.hours.length && !o.address ? '' : `<section class="prose">${o.hours.length ? `<div class="wrap"><h2>Hours</h2><ul class="hrs">${o.hours.map(h => `<li>${esc(h)}</li>`).join('')}</ul></div>` : ''}${o.address ? `<div class="wrap"><h2>Address</h2><p>${mapLink(c, o.address)}</p></div>` : ''}</section>`; };
const INNER = {
  Services: listing, 'Services & prices': listing, 'Tires & services': listing, Menu: listing, Contact: c => reach(c), Booking: c => reach(c, true),
  About: c => { const x = c.final.site.about; return opener(c, x, c.photos.about) + story(c, x.parts, spare(c, 1)) + band(c); },
  Gallery: c => opener(c, { title: 'Gallery', intro: `Photos from ${c.brief.business}.` }) + gallery(c, true) + band(c),
  'Location & hours': c => opener(c, { title: 'Location and hours', intro: c.final.order.address || c.brief.city }, spare(c, 2)) + when(c) + area(c) + band(c),
  'Visit us': c => opener(c, { title: 'Visit us', intro: c.final.order.address || c.brief.city }, spare(c, 2)) + when(c) + area(c) + band(c),
  'Service area': c => opener(c, { title: 'Service area', intro: c.s.area.text || c.brief.city }, spare(c, 2)) + area(c) + band(c),
  'Where we are': c => opener(c, { title: 'Where we are', intro: c.final.order.address || c.brief.city }, spare(c, 2)) + area(c) + band(c),
};
const KIND = { list: listing, reach: (c, p) => reach(c, /book|date/i.test(p)), about: c => INNER.About(c), towns: c => INNER['Service area'](c),
  gallery: (c, p) => opener(c, { title: p, intro: `Photos from ${c.brief.business}.` }) + gallery(c, true) + band(c),
  place: (c, p) => opener(c, { title: p, intro: c.final.order.address || c.brief.city }, spare(c, 2)) + when(c) + area(c) + band(c) };
function innerPage(c, page) {
  if (INNER[page]) return INNER[page](c); const kind = pageKind(page); if (kind !== 'own') return KIND[kind](c, page);
  const x = c.final.site.pages.find(p => p.name === page), i = c.final.site.pages.indexOf(x); return opener(c, x, spare(c, 2 + i * 2)) + story(c, x.parts, spare(c, 3 + i * 2)) + band(c);
}
// Always in reach of a thumb: call and message. It steps aside while the page itself shows those buttons.
const quick = c => `<div class="quick">${c.phone ? `<a class="btn" href="tel:${tel(c.phone)}">${icon('phone')}Call</a>` : ''}${c.page === contactPage(c) ? '' : `<a class="btn${c.phone ? ' quiet' : ''}" href="${!c.phone && looks(c) ? home(c, 'p-services') : contactPage(c) ? href(c, contactPage(c)) : home(c, 'p-contact')}">${c.phone ? 'Message' : esc(c.s.cta)}</a>`}</div>`;
// What search engines read. Only things the owner gave us.
const card = c => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'LocalBusiness', name: c.brief.business, description: c.s.description, url: `https://${c.final.domain}/`, ...(c.phone ? { telephone: tel(c.phone) } : {}), ...(c.final.order.address || c.brief.city ? { address: c.final.order.address || c.brief.city } : {}) }).replace(/</g, '\\u003c')}</script>`;
const QUICK = `(function(){var q=document.querySelector('.quick'),on=new Set();if(!q||!window.IntersectionObserver)return;var o=new IntersectionObserver(function(a){a.forEach(function(e){on[e.isIntersecting?'add':'delete'](e.target)});q.classList.toggle('off',on.size>0)});document.querySelectorAll('.hero .acts,.open .acts,.band .acts,.ask,.contact .big').forEach(function(n){o.observe(n)})})();`;
// Counts taps on the number, the map and WhatsApp for the owner's monthly report. Nothing about the visitor is sent.
export const TAP = `document.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(!a||!navigator.sendBeacon)return;var h=a.getAttribute('href'),k=/^tel:/.test(h)?'call':/^sms:|wa\\.me\\//.test(h)?'text':/google\\.com\\/maps|maps\\.app/.test(h)?'map':'';if(k)navigator.sendBeacon('/tap',k)});`;
export const SEND = `document.addEventListener('submit',function(e){var f=e.target.closest('[data-live]');if(!f)return;e.preventDefault();var n=f.querySelector('.note'),b=f.querySelector('.btn')||f.querySelector('button:not([type=button])'),d=new FormData(f),l={};
[].forEach.call(f.elements,function(i){if(!i.name||l[i.name])return;var t=i.dataset.item;if(!t){var g=i.type==='radio'||i.type==='checkbox'?i.closest('fieldset'):0,q=g?g.querySelector('legend'):i.closest('label');t=i.getAttribute('aria-label')||'';if(q){q=q.cloneNode(true);[].forEach.call(q.querySelectorAll('input,select,textarea,small'),function(x){x.remove()});t=q.textContent.trim()||t}}l[i.name]=t.replace(/\\\\s+/g,' ').slice(0,80)});
d.append('_labels',JSON.stringify(l));d.append('_kind',f.dataset.kind||'');d.append('_lang',document.documentElement.lang);b.disabled=true;n.hidden=true;
fetch(f.action,{method:'POST',headers:{accept:'application/json'},body:d}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(r.ok&&j.ok){n.textContent='Thank you. Your message was sent.';f.reset()}else n.textContent=j.error==='phone'?'Check the phone number, it needs 10 digits.':j.error==='many'?'We already have your messages. Please call if it is urgent.':'That did not send. Please try again in a minute.'})}).catch(function(){n.textContent='That did not send. Please try again in a minute.'}).then(function(){n.hidden=false;b.disabled=false;n.scrollIntoView({block:'nearest'})})});`;

function custom(c, page) {
  const i = c.s.pages.findIndex(p => p.name === page), p = c.s.pages[i]; if (!p) return null;
  return title(c, t(c, `pages.${i}.title`, 'h1'), t(c, `pages.${i}.intro`, 'p')) + (p.blocks.length ? `<section class="blocks"><div class="wrap split">${pic(c, 'about', { sizes: '(min-width:860px) 40vw, 90vw' })}<div>${p.blocks.map((_, j) => `<div class="blk">${t(c, `pages.${i}.blocks.${j}.title`, 'h2')}${t(c, `pages.${i}.blocks.${j}.text`, 'p')}</div>`).join('')}</div></div></section>` : '') + contact(c);
}
export const findPage = (brief, path) => brief.pages.find(p => pageSlug(p) === path.replace(/^\/|\/$/g, ''));

// Sections whose photo spot is empty (only happens with "only my photos") close the gap.
const FEW_CSS = `.mosaic.m1 .ph.ph{grid-column:1/-1}.strip .ph:only-child{flex-basis:100%}.wall .ph:only-child{grid-column:1/-1!important}.beside .stick:not(:has(.ph)){position:static}
@media(min-width:860px){.mosaic.m2 .ph.ph.ph{grid-column:span 6;height:28rem}.wall .ph:nth-child(2):last-child{grid-row:1/-1}.about .split:not(:has(.ph)) .words{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:2rem clamp(2.5rem,6vw,5.5rem);align-items:start}.about.k-crew .split:not(:has(.ph)) .words{padding-inline:max(3rem,calc((100vw - 78rem)/2))}}`;
// A page made from a logo wears its color in big areas, not only on buttons. Which areas depends on the customer, so two of them differ.
// bar: header. front: first screen. A logo that needs a white plate keeps a plain header and colors the first screen instead.
const FLAT = ['linen', 'sunny', 'stack', 'studio', 'frame'];
export const ownCss = c => {
  if (!c.colors.c1) return ''; const k = c.s.kits, flat = FLAT.includes(k.hero), plate = c.brief.logo?.plate || '#ffffff', sits = plate === c.colors.c1, n = [...c.brief.business].reduce((a, x) => a + x.charCodeAt(0), 0) % 3;
  const vars = '--ink:var(--on1);--muted:var(--on1);--link:var(--em1);--spark:var(--em1);--accent:var(--b1);--on-accent:var(--on-b1);background:var(--c1);color:var(--on1)', bar = (sits || c.s.dark) && k.hero !== 'poster' && (n < 2 || !flat), front = flat && (!bar || n === 0);
  return (bar ? `.top.top{${vars};border:0}.top.top .btn{background:var(--b1);color:var(--on-b1)}.top .fold nav{--ink:initial;background:#fff;color:#1a1a1a}.top .tel .i{color:inherit}` : '') + (front ? `.hero.hero{${vars}}.hero .onphoto .words{background:var(--c1)}.hero .btn.btn:not(.quiet){background:var(--b1);color:var(--on-b1)}.hero .chip{--ink:#1a1a1a;--muted:#444;--spark:#1a1a1a;color:#1a1a1a;background:#fff}` : '');
};
export const themeCss = c => `:root{${cssVars(c.colors)};color-scheme:${c.s.dark ? 'dark' : 'light'}}${BASE_CSS}${kitCss(c.s)}${c.final ? c.s.film ? innerCss('') : innerCss(c.s.design) : ''}${fontCss(c.s)}${c.s.show ? show.showCss(c.s) : ''}${c.final && c.s.film ? film.innerFilm(c.s) : ''}${ownCss(c)}${c.brief.ownOnly || !(c.s.stock || c.brief.stock).length ? FEW_CSS : ''}${c.google ? GOOGLE_CSS : ''}`.replaceAll('/_a/', `${c.assets}/_a/`);
export function renderPage(c, page, { body, extra = '' } = {}) {
  c.page = page; const fin = c.final, at = fin?.domain ? `https://${fin.domain}/${page === 'Home' ? '' : pageSlug(page) + '/'}` : '';
  let inner = body ?? (fin && page !== 'Home' ? innerPage(c, page) : PAGES[page] ? PAGES[page](c) : custom(c, page));
  // One h1 per page: sections that lead an inner page get their h2 promoted.
  if (!/<h1/.test(inner)) inner = inner.replace(/<h2([\s\S]*?)<\/h2>/, '<h1 class="h2"$1</h1>').replace('class="h2" class="', 'class="h2 ');
  const ttl = page === 'Home' ? `${c.brief.business}${c.brief.city ? ` | ${c.brief.typed && !c.s.site ? '' : c.brief.trade + ' in '}${c.brief.city}` : ''}` : `${page} | ${c.brief.business}${fin && c.brief.city ? `, ${c.brief.city.split(',')[0]}` : ''}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(ttl)}</title><meta name="description" content="${esc(fin?.site.descriptions.find(d => d.page === page)?.text || c.s.description)}">${fin?.live && fin.domain && page !== 'Not found' ? `<link rel="canonical" href="${esc(at)}"><meta property="og:title" content="${esc(ttl)}"><meta property="og:url" content="${esc(at)}"><meta property="og:type" content="website">${page === 'Home' ? card(c) : ''}` : '<meta name="robots" content="noindex,nofollow">'}<meta name="theme-color" content="${c.colors.bg}"><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${c.colors.accent}"/><text x="16" y="23" font-size="20" font-family="Arial" font-weight="700" text-anchor="middle" fill="${c.colors.onAccent}">${esc(c.brief.business[0].toUpperCase())}</text></svg>`)}">
<style id="theme">${themeCss(c)}</style></head><body class="d-${c.s.design}${c.s.flip ? ' flip' : ''}${page === 'Home' ? '' : ' inner'}">${fin ? '' : topBar(c)}<div id="site">${head(c, page)}<main>${inner}</main>${foot(c)}${fin ? quick(c) : ''}</div>
<script>${c.s.film ? film.FILM_JS : ''}${c.s.extra?.some(x => x.form) ? PART_JS : ''}${fin ? QUICK : ''}${fin?.send ? SEND : ''}${fin?.live ? TAP : ''}document.addEventListener('submit',function(e){var f=e.target.closest('[data-demo]');if(!f)return;e.preventDefault();var n=f.querySelector('.note');n.hidden=false});document.addEventListener('click',function(e){var a=e.target.closest('[data-for]');if(a){document.querySelectorAll('.contact input[name=for]').forEach(function(i){i.checked=i.value===a.dataset.for});document.querySelectorAll('.brief select[name=for]').forEach(function(i){i.value=a.dataset.for})}var d=document.querySelector('.fold[open]');if(d&&(!d.contains(e.target)||e.target.closest('a')))d.open=false})</script>${c.google ? googleScript(c.base, c.live && c.brief.googlePhotos ? 6 : 0) : ''}${extra}</body></html>`;
}
