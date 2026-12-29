// Picks the one look a business gets. All in code: the AI only writes the words.
// Colors: the customer's logo first, then the colors they typed, then their current website (the AI reads it), then what suits the trade.
import { FONTS } from './fonts.js';
import { GUIDES, OTHER_GUIDE } from './guides.js';
import { tradeKey } from './trades.js';
import { toOklch, logoInfo, svgInfo } from './color.js';

export const guideKey = b => tradeKey(b.tradeKey, b.trade) || 'other';
export const guideFor = b => GUIDES[guideKey(b)] || OTHER_GUIDE;
const ground = g => ({ dark: g === 'dark', paper: g === 'paper' });
export const HEROES = { crew: ['quote', 'bar'], sunny: ['split', 'card'] }; // first screens a layout can have; the others have one
export const sameLook = (a, b) => ['design', 'font', 'brand', 'hero', 'flip'].every(k => (a[k] || '') === (b[k] || ''));

// The customer's own colors on a clean page. Only "black" or "dark" in their own words makes the page dark.
export function treatments({ brand, second, dark }) {
  // White or pale gray can't carry a light page, so the darker color leads there.
  const pale = toOklch(brand)[0] > 0.85 && toOklch(brand)[1] < 0.05 && second !== brand, c = pale && !dark ? { brand: second, second: brand } : { brand, second };
  return dark ? [{ ...c, dark: true, paper: false }] : [{ ...c, dark: false, paper: false }, { ...c, dark: false, paper: true }];
}
// A logo drawn for light paper can't sit on a black page, and one with a white box around it would show the box on cream.
const fits = (c, logo) => !logo || (logo.light ? true : !c.dark && !(c.paper && !logo.clear));
function dice(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }

// One look for one business: a layout leading companies in the trade use, with lettering, colors and first screen that customers before them did not get.
// used: looks already given to others in this trade, newest first. A look is never given twice while an unused one is left.
export function chooseLook(b, used = [], seed = b.id || b.business) {
  const g = guideFor(b), roll = dice(seed), own = b.colorsFrom !== 'trade', sets = (own ? treatments(b.startColors) : g.p.map(([brand, second, at]) => ({ brand, second, ...ground(at) }))).filter(c => fits(c, b.logo));
  if (!sets.length) sets.push({ ...(own ? b.startColors : { brand: g.p[0][0], second: g.p[0][1] }), dark: false, paper: false });
  const seen = f => { const i = used.findIndex(f); return i < 0 ? 0 : 0.3 + 1 / (1 + i / 3); }; let best, low = Infinity;
  g.d.forEach((design, rank) => { for (const font of Object.keys(FONTS[design])) for (const c of sets) for (const hero of HEROES[design] || ['']) for (const flip of [false, true]) {
    const l = { design, font, ...c, hero, flip }; if (c.dark && design === 'sunny') continue; // rounded and friendly needs daylight
    const s = roll() * 2 + rank * 0.7 + (used.some(u => sameLook(u, l)) ? 60 : 0) + seen(u => u.design === design && u.font === font) * 8 + seen(u => u.design === design) * 1.5 + (hero && g.h && hero !== g.h && g.h !== 'x' ? 0.8 : 0) + seen(u => u.design === design && u.hero === hero) + (own ? 0 : seen(u => u.brand === c.brand) * 4);
    if (s < low) { low = s; best = l; }
  } });
  return { ...best, ...(b.colorsFrom === 'logo' ? { calm: true } : {}), ...(g.o ? { order: g.o } : {}) };
}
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
