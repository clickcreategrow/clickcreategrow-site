// Picks three clearly different looks for one business. All in code, so three looks cost the same as one.
// Colors: the customer's logo first, then the colors they typed, then their current website (the AI reads it), then what suits the trade.
import { FONTS } from './fonts.js';
import { GUIDES, OTHER_GUIDE } from './guides.js';
import { tradeKey } from './trades.js';
import { toOklch, logoInfo, svgInfo } from './color.js';

export const guideKey = b => tradeKey(b.tradeKey, b.trade) || 'other';
export const guideFor = b => GUIDES[guideKey(b)] || OTHER_GUIDE;
const KIN = { corner: 'block', sunny: 'block', linen: 'center', frame: 'photos', crew: 'full', studio: 'poster' }; // layouts whose first screens feel related
const hueGap = (a, b) => { const [, ca, ha] = toOklch(a), [, cb, hb] = toOklch(b), d = Math.abs(ha - hb); return ca < 0.04 || cb < 0.04 ? 180 : Math.min(d, 360 - d); };
const ground = g => ({ dark: g === 'dark', paper: g === 'paper' });
export const sameLook = (a, b) => a.design === b.design && a.font === b.font && a.brand === b.brand;

// One set of customer colors, used three ways: as asked, with the two colors trading places, and on another ground.
export function treatments({ brand, second, dark }, darkOk) {
  // White or pale gray can't carry a light page, so the darker color leads there.
  const pale = toOklch(brand)[0] > 0.85 && toOklch(brand)[1] < 0.05 && second !== brand, day = pale ? { brand: second, second: brand } : { brand, second };
  const two = !pale && second !== brand && toOklch(second)[1] > 0.05 && hueGap(brand, second) > 25;
  const night = !!dark || darkOk;
  return [{ ...(dark ? { brand, second } : day), dark: !!dark, paper: false }, { ...(two ? { brand: second, second: brand } : day), dark: false, paper: true }, { ...(night ? { brand, second } : day), dark: night, paper: false }];
}
function dice(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }

// used: looks already given to others in this trade, newest first. A look is never given twice while an unused one is left.
export function chooseLooks(b, used = [], seed = b.id || b.business) {
  const g = guideFor(b), roll = dice(seed), own = b.colorsFrom === 'trade' ? null : treatments(b.startColors, g.dark), out = [];
  const seen = f => { const i = used.findIndex(f); return i < 0 ? 0 : 0.3 + 1 / (1 + i / 3); };
  for (let n = 0; n < 3; n++) {
    const sets = own ? [own[n]] : g.p.map(([brand, second, at]) => ({ brand, second, ...ground(at) })); let best, low = Infinity;
    g.d.forEach((design, rank) => { for (const font of Object.keys(FONTS[design])) for (const c of sets) {
      const l = { design, font, ...c };
      let s = roll() * (n ? 5 : 2) + rank * (n ? 0.2 : 0.7) + (used.some(u => sameLook(u, l)) ? 60 : 0) + seen(u => u.design === design && u.font === font) * 8 + seen(u => u.design === design) * 1.5 + (own ? 0 : seen(u => u.brand === c.brand) * 4);
      for (const o of out) s += (o.design === design ? 500 : 0) + (KIN[o.design] === KIN[design] ? 15 : 0) + (own ? 0 : (o.brand === c.brand ? 200 : 0) + (hueGap(o.brand, c.brand) < 35 ? 12 : 0) + (o.dark === c.dark && o.paper === c.paper ? 9 : 0));
      if (s < low) { low = s; best = l; }
    } });
    out.push(best);
  }
  return out;
}
// Colors found in the logo win over everything else.
export function useLogo(b, info) {
  if (!info) return b;
  b.logo = { plate: info.plate };
  if (!info.colors.length) return b;
  const [brand, second] = info.colors;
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
