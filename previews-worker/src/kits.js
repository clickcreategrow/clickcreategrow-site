// Building blocks. A page is put together from parts: its first screen, services, about, steps and so on can each come from a different layout,
// with one lettering, one corner style and one set of colors over all of them. So two businesses in the same trade never get the same page.
// The layouts live in designs.js, each written as one whole design. Here every rule is tied to the section that wears it (class k-name),
// and the things that must match across a page (lettering, corners) are taken out and set once.
import { DESIGNS } from './designs.js';

// Letter widths a layout was drawn for, and the lettering styles: how wide, how tight, capitals or not.
const CW = { corner: 0.68, crew: 0.47, studio: 0.8, linen: 0.66, frame: 0.62, sunny: 0.6, poster: 0.62, stack: 0.62, rows: 0.64, reel: 0.64, pair: 0.64, wide: 0.64, mid: 0.64, left: 0.64 };
const TYPE = {
  corner: 'body{font-size:1.2rem}.btn,.ask input,.ask textarea,.ask label{font-size:1.15rem}.hero h1{line-height:1}',
  crew: 'h1,h2,h1.h2{text-transform:uppercase;line-height:.92}.hero h1{line-height:.87}h3{line-height:1}.mark{font-size:1.9rem;text-transform:uppercase}.mark.long{font-size:1.4rem}',
  studio: 'h1,h2,h1.h2,.mark,.fname{font-stretch:125%;letter-spacing:-.025em}.hero h1{line-height:.96;letter-spacing:-.04em}h3{font-stretch:112%;letter-spacing:-.01em}.num{font-stretch:125%}.mark{font-size:1.25rem}.mark.long{font-size:1rem}',
  linen: 'h1,h2,h1.h2{letter-spacing:-.015em;line-height:1.12}',
  frame: 'body{font-size:1.125rem}h1,h2,h1.h2{letter-spacing:-.03em}.hero h1{line-height:1.03}',
  sunny: 'h1,h2,h1.h2{letter-spacing:-.025em;line-height:1.06}.hero h1{line-height:1.02}',
};
// Corners: button, photo, card, small tile, one big sweeping corner, input.
const SHAPE = { sharp: ['.15rem', '0rem', '.2rem', '.15rem', '0rem', '.15rem'], soft: ['.6rem', '.7rem', '.9rem', '.55rem', '2.5rem', '.6rem'], round: ['2rem', '1.5rem', '1.35rem', '.85rem', '6rem', '.8rem'] };
export const SHAPES = Object.keys(SHAPE);

export const SECTIONS = ['top', 'facts', 'services', 'about', 'steps', 'gallery', 'area', 'tips', 'contact', 'foot'];
const OLD_SHAPE = { corner: 'round', crew: 'sharp', studio: 'sharp', linen: 'soft', frame: 'soft', sunny: 'round' };
// Fills in what a look doesn't say, so a look that only names a design is that whole design.
export function dressed(l) {
  const d = l.design, kits = Object.fromEntries(SECTIONS.map(s => [s, l.kits?.[s] || d]));
  return { type: l.type || d, shape: l.shape || OLD_SHAPE[d] || 'soft', kits: { hero: l.kits?.hero || d, ...kits } };
}

/* ---------- taking a design apart ---------- */
// Splits CSS into [selector, body] pairs; an @media block holds its own list.
function parse(css) {
  const out = []; let i = 0;
  while (i < css.length) {
    const a = css.indexOf('{', i); if (a < 0) break;
    const sel = css.slice(i, a).trim(); let n = 1, j = a + 1; while (n) { const c = css[j++]; if (c === '{') n++; else if (c === '}') n--; }
    const body = css.slice(a + 1, j - 1); out.push([sel, sel[0] === '@' ? parse(body) : body]); i = j;
  }
  return out;
}
const commas = s => { const out = ['']; let n = 0; for (const c of s) { if (c === '(') n++; if (c === ')') n--; if (c === ',' && !n) out.push(''); else out[out.length - 1] += c; } return out.map(x => x.trim()); };
const HEADING = /(^|[\s>])(h[123](\.h2)?|\.big)$/, ROOT = /^(--hw|--line|--gap)$/;
const corner = v => v.replace(/([\d.]+)rem/g, (m, x) => +x >= 4 && +x <= 8 ? 'var(--rl)' : +x > 8 ? m : +x >= 2 ? 'var(--r-btn)' : +x >= 0.6 && +x <= 0.9 ? 'var(--rs)' : 'var(--r)');
const grow = v => /clamp\(/.test(v) ? v.replace(/clamp\([^()]*\)/, m => `calc(${m}*var(--hs,1))`) : v.replace(/^(min\()?([\d.]+rem)/, (m, a = '', b) => `${a}calc(${b}*var(--hs,1))`);
function props(body, sel, root) {
  const head = HEADING.test(sel), out = [];
  for (const d of body.split(/;(?![^(]*\))/)) {
    const k = d.slice(0, d.indexOf(':')).trim(); let v = d.slice(d.indexOf(':') + 1).trim(); if (!k) continue;
    if (root) { if (ROOT.test(k)) out.push(`${k}:${v}`); continue; }
    if (k === '--r' || k === '--rc' || k === '--r-btn') continue;
    if (/radius/.test(k)) v = corner(v);
    if (head && /^(text-transform|letter-spacing|font-stretch|line-height)$/.test(k)) continue;
    if (/num$/.test(sel) && /^(letter-spacing|font-stretch)$/.test(k)) continue;
    if (head && k === 'font-size') v = /big$/.test(sel) ? `min(${grow(v)},9vw)` : grow(v);
    out.push(`${k}:${v}`);
  }
  return out.join(';');
}
const OWN = /^\.(hero|facts|services|about|steps|gallery|area|tips|contact|top|foot)(?![\w-])/, SKIP = /^(body|\.btn|\.badge|\.sv|\.mark(\.long)?|\.fname|\.ask (input|textarea|select))$/;
// wears: the sections that use this layout. Rules for the others are left out.
function tie(rules, kit, wears) {
  let out = '';
  for (const [sel, body] of rules) {
    if (Array.isArray(body)) { const x = tie(body, kit, wears); if (x) out += `${sel}{${x}}`; continue; }
    if (sel === '#site') { out += `${sel}{${body}}`; continue; }
    for (let s of commas(sel)) {
      if (SKIP.test(s)) continue;
      const me = `:where(.k-${kit})`, root = s === ':root'; let to;
      if (root) to = me;
      else {
        let pre = ''; s = s.replace(/^\.d-\w+(:not\(\.inner\))?\s+/, (m, a) => { pre = a ? 'body:not(.inner) ' : ''; return ''; }).replace(/^\.flip\s+/, () => { pre += '.flip '; return ''; });
        const own = OWN.exec(s); if (own && !wears.has(own[1])) continue;
        to = pre + (own ? s.replace(OWN, m => m + me) : `${me} ${s}`);
      }
      const p = props(body, s, root); if (p) out += `${to}{${p}}`;
    }
  }
  return out;
}
const PARSED = {}, cache = new Map();
const scale = (kit, type) => ((CW[kit] / CW[type]) ** 0.85).toFixed(3);
// Everything a look needs: lettering style, corners, and only the layout rules its sections use. Goes after the shared base.
export function kitCss(look) {
  const { type, shape, kits } = dressed(look), key = JSON.stringify([type, shape, kits]); if (cache.has(key)) return cache.get(key);
  const [btn, r, rc, rs, rl, ri] = SHAPE[shape], used = {}; for (const [s, k] of Object.entries(kits)) (used[k] ||= new Set()).add(s);
  const css = `:root{--cw:${CW[type]};--hs:${((0.64 / CW[type]) ** 0.85).toFixed(3)};--r-btn:${btn};--r:${r};--rc:${rc};--rs:${rs};--rl:${rl};--ri:${ri}}`
    + Object.entries(used).filter(([k]) => DESIGNS[k]).map(([k, wears]) => `:where(.k-${k}){--hs:${scale(k, type)}}` + tie(PARSED[k] ||= parse(DESIGNS[k].css), k, wears)).join('')
    + `.badge,.sv{border-radius:var(--rs)}.ask input,.ask textarea,.ask select{border-radius:var(--ri)}` + TYPE[type];
  if (cache.size > 40) cache.clear(); cache.set(key, css); return css;
}

// What each part stands on, so two colored areas never touch and a page is not a stack of color blocks. '' is the plain page.
export const GROUND = {
  services: { linen: 'soft' }, about: { corner: 'soft', crew: 'soft', studio: 'accent' }, steps: { corner: 'accent', crew: 'deep', studio: 'soft', frame: 'accent', sunny: 'soft' },
  tips: { corner: 'soft', linen: 'soft', sunny: 'soft' }, area: { crew: 'deep' }, contact: { corner: 'block', crew: 'deep', studio: 'block', linen: 'block', frame: 'block', mid: 'soft' },
  facts: { corner: 'block', crew: 'accent', studio: 'block', linen: 'block', sunny: 'block' }, gallery: {},
};
export const ground = (section, kit) => GROUND[section]?.[kit] || '';
