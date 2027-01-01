// Picks the one look a business gets. All in code: the AI only writes the words.
// Colors: the customer's logo first, then the colors they typed, then their current website (the AI reads it), then what suits the trade.
import { FONTS } from './fonts.js';
import { GUIDES, OTHER_GUIDE } from './guides.js';
import { tradeKey, walkIn } from './trades.js';
import { toOklch, logoInfo, svgInfo } from './color.js';
import { EDGES, CARDS, ACCENT_FOR } from './show.js';
import { FILM } from './film.js';

export const guideKey = b => tradeKey(b.tradeKey, b.trade) || 'other';
export const guideFor = b => GUIDES[guideKey(b)] || OTHER_GUIDE;
// A dark page suits these. Everyone else gets a bright one, which reads friendlier and shows the photos better.
const NIGHT = /Restaurant|Barber|detailing|gym|DJ|Tattoo|Photography/;
const ground = g => ({ dark: g === 'dark', paper: g === 'paper' });
const PARTS = ['services', 'about', 'steps', 'tips', 'contact', 'gallery', 'area', 'top'];
// Lettering that sits well with each kind of business, starting from the styles its trade guide names, and the corners that go with it.
const NEAR = { crew: ['studio', 'frame'], sunny: ['frame', 'corner'], linen: ['frame', 'corner'], studio: ['crew', 'frame'], corner: ['linen', 'sunny'], frame: ['sunny', 'studio'] };
const EDGE = { crew: ['sharp', 'soft'], studio: ['sharp', 'soft'], linen: ['soft', 'round'], corner: ['round', 'soft'], frame: ['soft', 'sharp', 'round'], sunny: ['round', 'soft'] };
// Section orders that read well. The trade guide's own order is one of them.
const ORDERS = ['facts services steps about gallery google area tips', 'facts services about steps gallery google area tips', 'facts about services gallery steps google area tips', 'facts services gallery about google steps area tips', 'facts gallery services steps google about tips area'].map(x => x.split(' '));
const TELLS = ['dark', 'type', 'font', 'shape', 'brand', 'hero', 'flip', 'design', 'accent2', 'edge', 'card', 'voice'];
// Pictures without words come after the services: right under the first photo they would look like more of the same.
const late = o => { const a = o.filter(x => x !== 'gallery'); a.splice(a.indexOf('services') + 1 + (o.indexOf('gallery') > o.indexOf('services') + 1 ? 1 : 0), 0, 'gallery'); return a; };
export const sameLook = (a, b) => TELLS.every(k => (a[k] || '') === (b[k] || '')) && PARTS.every(k => a.kits?.[k] === b.kits?.[k]);

// The customer's own colors on a clean page. Only "black" or "dark" in their own words makes the page dark.
export function treatments({ brand, second, dark }) {
  // White or pale gray can't carry a light page, so the darker color leads there.
  const pale = toOklch(brand)[0] > 0.85 && toOklch(brand)[1] < 0.05 && second !== brand, c = pale && !dark ? { brand: second, second: brand } : { brand, second };
  return dark ? [{ ...c, dark: true, paper: false }] : [{ ...c, dark: false, paper: false }, { ...c, dark: false, paper: true }];
}
// A logo drawn for light paper can't sit on a black page, and one with a white box around it would show the box on cream.
const fits = (c, logo) => !logo || (logo.light ? true : !c.dark && !(c.paper && !logo.clear));
function dice(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }

// One look for one business: parts, lettering, corners and colors that suit the trade, in a combination nobody else in it has.
// It draws a few hundred complete looks and keeps the best one. Whatever recent customers in the trade got counts against a look,
// most of all the first screen, the lettering and the color, because those are what people notice.
// used: looks already given to others in this trade, newest first.
// For funeral homes, crime scene cleaning, bail and the like: quiet colors and calm lettering, whatever the trade list says.
const QUIET = [['#23415a', '#b8c7d3'], ['#2f4a43', '#c9b98f'], ['#37405a', '#c3a974'], ['#4a3f4f', '#cdbfae'], ['#3b4a3f', '#d3c3a8'], ['#4d4038', '#b9c4c0']];
export function chooseLook(b, used = [], seed = b.id || b.business) {
  const g = guideFor(b), roll = dice(seed), pick = a => a[Math.floor(roll() * a.length)], own = b.colorsFrom !== 'trade', sets = (own ? treatments(b.startColors) : b.serious ? QUIET.flatMap(([brand, second]) => [false, true].map(paper => ({ brand, second, dark: false, paper }))) : g.p.map(([brand, second, at]) => ({ brand, second, ...ground(at) }))).filter(c => fits(c, b.logo));
  if (!sets.length) sets.push({ ...(own ? b.startColors : { brand: g.p[0][0], second: g.p[0][1] }), dark: false, paper: false });
  const types = b.serious ? ['linen', 'studio', 'frame'] : [...new Set([...g.d, ...g.d.flatMap(d => NEAR[d])])], rankOf = d => { const i = g.d.indexOf(d); return i < 0 ? 1.2 : i * 0.35; }, rough = g.d[0] === 'crew';
  // How recently something was used: 1 for the last customer, fading out over about eight.
  const seen = {}; for (const [i, u] of used.slice(0, 60).entries()) for (const [k, v] of [...TELLS.map(t => [t, u[t]]), ['kithero', u.kits?.hero], ['order', u.order], ...PARTS.map(p => [p, u.kits?.[p]])]) seen[`${k}:${v}`] ??= 1 / (1 + i / 3) + 0.15;
  const was = (k, v) => seen[`${k}:${v}`] || 0, taken = used.slice(0, 300); let best, low = Infinity;
  const orders = [...(g.o ? [g.o] : []), ...ORDERS], inside = b.menu || b.where === 'visit' || b.serious;
  // The base design still names the inner pages of a finished site. The home page is built from the parts in film.js.
  const few = b.stock?.length < 8 && !b.media?.length;
  for (let n = 0; n < 1500; n++) {
    const type = pick(types), font = pick(Object.keys(FONTS[type])), shape = pick(EDGE[type]), c = pick(sets), flip = roll() < 0.4, order = late(pick(orders)), k = p => pick(FILM[p]), kits = Object.fromEntries(['hero', 'top', 'facts', 'services', 'about', 'steps', 'area', 'tips', 'contact', 'gallery', 'foot'].map(p => [p, k(p)]));
    // Companies that drive to the customer open with the request form. Places people walk into open with the place, and ask at the end.
    const hero = inside ? '' : 'form', photo = ['wide', 'stage'].includes(kits.hero); if (rough && (type === 'linen' || kits.hero === 'trio')) continue;
    if (kits.top === 'over' && (!photo || b.logo)) continue; // a see-through menu needs a photo under it and a name we draw ourselves
    if (!b.media?.length && b.stock?.length < 12 && kits.hero === 'trio') continue;
    if (few && (kits.hero === 'trio' || kits.about === 'duo' || kits.steps === 'night' || kits.gallery === 'reel')) continue;
    // Two big blocks of color never touch: with nothing between them they read as one long slab.
    const seq = order.filter(x => x !== 'facts' && x !== 'google' && !(x === 'steps' && walkIn(b))).map(x => ({ about: kits.about === 'big', steps: kits.steps === 'night', area: kits.area === 'drawn' })[x] || false).concat(true); if (seq.some((x, i) => x && seq[i + 1])) continue;
    const blocks = (kits.about === 'big') + (kits.steps === 'night') + (kits.area === 'drawn') + (kits.hero === 'bill') * 0.5; if (blocks > 2) continue; // color in big blocks, not everywhere
    const z = used[0]; if (z?.kits && (z.font === font || z.kits.hero === kits.hero || z.kits.services === kits.services)) continue; // never like the one just before
    const voice = pick(type === 'crew' || type === 'studio' ? ['plain', 'color', 'color'] : type === 'linen' || type === 'corner' ? ['second', 'second', 'color', 'plain'] : ['color', 'second', 'plain']);
    const l = { show: 1, film: 1, voice, design: type, hero, type, font, accent2: pick(ACCENT_FOR[type]), edge: pick(EDGES), card: c.dark ? pick(['lift', 'line']) : pick(CARDS), shape, ...c, flip, kits, order };
    // One dark block in the middle is plenty, and the menu bar and the strip under the photo should not both be dark.
    let s = roll() * 1.6 + rankOf(type) * 1.2 + (g.o && order.join() === late(g.o).join() ? -0.4 : 0) + (blocks === 0 ? 0.9 : 0) + (kits.top === 'float' && b.logo ? 0.5 : 0) + (b.serious && (kits.hero === 'bill' || kits.gallery === 'reel') ? 3 : 0) + (kits.hero === 'cut' && l.edge === 'flat' ? 0.6 : 0) + (c.dark && !own && !NIGHT.test(guideKey(b)) ? 9 : 0)
      + was('kithero', kits.hero) * 9 + was('type', type) * 2 + was('font', font) * 7 + was('voice', voice) * 1.5 + was('accent2', l.accent2) * (voice === 'second' ? 2 : 0) + was('edge', l.edge) * (kits.hero === 'cut' ? 1.5 : 0) + was('shape', shape) + was('dark', c.dark) * (c.dark ? 1.5 : 0) + was('order', order.join()) * 1.2 + (own ? 0 : was('brand', c.brand) * 5) + was('services', kits.services) * (b.menu ? 0 : 7) + was('about', kits.about) * 3.5 + was('steps', kits.steps) * 1.8 + was('contact', kits.contact) * 1.5 + was('gallery', kits.gallery) * 1.5 + (was('area', kits.area) + was('tips', kits.tips) + was('top', kits.top)) * 1.2;
    if (s < low && !taken.some(u => sameLook(u, l))) { low = s; best = l; }
  }
  return { ...best, ...(b.colorsFrom === 'logo' ? { calm: true } : {}) };
}
// The same trade shares one set of photos, so each customer gets them in their own order. The first one stays: it suits the top best.
export function shufflePhotos(stock, seed) { const roll = dice('photos' + seed), a = stock.slice(1); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return [...stock.slice(0, 1), ...a]; }
// Colors found in the logo win over everything else. A black, white or gray logo has none to give: it goes with any color,
// so the ones they typed or the trade's own colors stay, on a ground the logo can stand on.
export function useLogo(b, info) {
  if (!info) return b;
  b.logo = { plate: info.plate, clear: info.clear, light: info.light };
  const real = info.colors.filter(c => toOklch(c)[1] > 0.05); if (!real.length) return b;
  const [brand, second] = [...real, ...info.colors.filter(c => !real.includes(c))];
  b.startColors = { brand, second: second || brand, dark: false }; b.colorsFrom = 'logo';
  return b;
}
export async function readLogo(env, key) {
  if (!key || !env.MEDIA) return null;
  try {
    const o = await env.MEDIA.get(key); if (!o) return null;
    if (/svg/.test(o.httpMetadata?.contentType || '')) return svgInfo((await o.text()).slice(0, 300_000));
    if (!env.IMAGES) return null;
    const px = new Uint8Array(await (await env.IMAGES.input(o.body).transform({ width: 64, height: 64, fit: 'squeeze' }).output({ format: 'rgba' })).response().arrayBuffer());
    return px.length === 64 * 64 * 4 ? logoInfo(px, 64, 64) : null;
  } catch (e) { console.error('logo', e?.message); return null; }
}
