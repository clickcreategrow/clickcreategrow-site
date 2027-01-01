// Turns one or two brand colors into a full palette whose text is always readable.
// Works in OKLCH so "a bit darker" looks the same amount darker for every hue.
const toLin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const toGam = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
export const isHex = s => /^#[0-9a-f]{6}$/i.test(s || '');
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export function toOklch(hex) {
  const [r, g, b] = rgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function lin(L, C, H) {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
export function toHex(L, C, H) {
  // lower the chroma until the color fits on a screen
  let c = C, v = lin(L, c, H);
  while (c > 0.001 && v.some(x => x < -0.0005 || x > 1.0005)) { c -= 0.004; v = lin(L, Math.max(0, c), H); }
  return '#' + v.map(x => Math.round(toGam(Math.min(1, Math.max(0, x))) * 255).toString(16).padStart(2, '0')).join('');
}
const lum = h => { const [r, g, b] = rgb(h).map(toLin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Move a color's lightness (dir -1 darker, +1 lighter) until it reads against bg.
function until(hex, bg, min, dir) {
  let [L, C, H] = toOklch(hex), h = hex;
  while (contrast(h, bg) < min && L > 0.02 && L < 0.99) { L += dir * 0.01; h = toHex(L, C, H); }
  return h;
}

// calm: the colors come from a logo, so nothing else may appear on the page: every tint, dark area and accent is made from those colors.
export function palette({ brand, second, dark = false, paper = false, calm = false, plate = '' }) {
  if (!isHex(brand)) brand = '#1f4e79';
  if (!isHex(second)) second = brand;
  const [bL, bC, bH] = toOklch(brand), [, sC, sH] = toOklch(second);
  // Logo colors that pull apart, like red and green, keep the big areas neutral. Ones that sit together, like red and yellow, color the whole page.
  const apart0 = Math.min(Math.abs(bH - sH), 360 - Math.abs(bH - sH)), fights = calm && sC > 0.06 && bC > 0.06 && apart0 > 85;
  const tint = fights ? 0.004 : Math.min(bC, 0.02);
  // Paper: a warm off-white page, leaning toward the second color when that one is warm.
  const pH = sC > 0.02 && sH > 40 && sH < 130 ? sH : 80;
  const bg = dark ? toHex(0.17, tint * 0.5, bH) : paper ? toHex(0.972, 0.014, pH) : '#ffffff';
  const soft = dark ? toHex(0.225, tint * 0.6, bH) : paper ? toHex(0.932, 0.026, pH) : fights ? toHex(0.965, 0.003, bH) : calm && sC > 0.06 ? toHex(0.95, 0.042, sH) : calm ? toHex(0.955, Math.min(bC * 0.25, 0.03), bH) : toHex(0.965, Math.min(bC * 0.12, 0.014), bH);
  const ink = dark ? toHex(0.965, tint * 0.25, bH) : toHex(0.2, tint, bH);
  const muted = until(toHex(dark ? 0.76 : 0.46, tint * 0.8, bH), soft, 4.6, dark ? 1 : -1);
  // Dark yellow turns to mud, so a yellow brand borrows the second color for its dark sections.
  const mud = bH > 60 && bH < 125, dH = mud ? sH : bH, dC = mud ? (sH > 60 && sH < 125 ? 0.03 : sC) : bC;
  // Logo colors far apart, like red and green: the dark areas take whichever one stays itself when dark.
  const other = sH > 40 && sH < 120 ? bH : sH, deep = fights && !dark ? toHex(0.3, 0.075, other) : calm && !dark ? toHex(mud && sC < 0.06 ? 0.24 : 0.33, Math.min(dC, 0.14), dH) : dark ? toHex(0.125, tint * 0.5, bH) : toHex(0.235, fights ? 0.012 : Math.min(dC * 0.45, 0.06), dH);
  const onDeep = toHex(0.97, 0.006, bH);
  // Buttons and color blocks: white or near-black text, whichever is stronger, nudged until it passes.
  const night = toHex(0.17, 0.015, bH);
  const on = c => contrast('#ffffff', c) >= 3.4 || contrast('#ffffff', c) >= contrast(night, c) ? '#ffffff' : night;
  const fill = c => { const t = on(c); return [until(c, t, 4.6, t === '#ffffff' ? -1 : 1), t]; };
  let base = brand;
  if (dark && contrast(brand, bg) < 2.2) base = toHex(Math.max(bL, 0.55), bC, bH);
  if (!dark && contrast(brand, bg) < 1.35) base = toHex(0.8, bC, bH);
  const [accent, onAccent] = fill(base);
  let two = second === brand ? toHex(dark ? 0.32 : 0.9, Math.min(bC * 0.5, 0.06), bH) : second;
  if (contrast(two, accent) < 1.5) {
    const aH = toOklch(accent)[2], apart = Math.abs(aH - sH), real = sC > 0.06 && Math.min(apart, 360 - apart) > 50;
    // Two strong colors of the same weight, like red and green: keep both, one a step darker or lighter.
    if (real) two = until(second, accent, 1.6, toOklch(accent)[0] > 0.45 && !dark ? -1 : 1); else two = toHex(dark ? 0.35 : 0.9, Math.min(sC * 0.5, 0.07), sH);
  }
  const [pop, onPop] = fill(two);
  // The one other big colored area on a page. With two strong colors that fight, it goes neutral.
  const [block, onBlock] = fights ? [deep, onDeep] : [pop, onPop];
  // Icons and small marks carry the second color, darkened until it reads.
  const link = until(accent, soft, 4.6, dark ? 1 : -1), spark = sC > 0.06 && !(calm && sH > 60 && sH < 120) /* yellow only reads as brown */ && Math.min(Math.abs(bH - sH), 360 - Math.abs(bH - sH)) > 25 ? until(second, soft, 4.6, dark ? 1 : -1) : link;
  // On a dark photo: the brighter of their two colors, so a navy or forest green button never sinks into the picture.
  const night1 = '#1a1a1a', hot = contrast(accent, night1) >= 2.6 && toOklch(accent)[1] > 0.09 ? accent : pop, onHot = hot === accent ? onAccent : onPop;
  // Pages made from a logo: big areas in the logo's own color, the other color on the buttons that sit on it.
  // A logo on its own colored plate gets exactly that color behind it, so it melts into the header.
  const p = isHex(plate) && toOklch(plate)[1] > 0.06 ? plate : '', [c1, on1] = p && contrast(p, on(p)) >= 3.4 ? [p, on(p)] : [accent, onAccent];
  const b1 = !fights && contrast(pop, c1) >= 1.7 ? [pop, onPop] : [on1, until(c1, on1, 4.6, on1 === '#ffffff' ? -1 : 1)];
  const own = calm ? { c1, on1, b1: b1[0], onB1: b1[1], em1: contrast(pop, c1) >= 3 && !fights ? pop : on1 } : {};
  // The new format's one dark color: the brand itself, deep enough for white text. glow: the lighter lettering that sits on it.
  // A second color that is already dark (red and navy, orange and black) takes the big areas, and the brand lights them up. Black and gray brands stay black.
  const two0 = second !== brand && toOklch(second)[0] < 0.42 && bL > toOklch(second)[0] + 0.1, sL = toOklch(second)[0], olive = mud && bL < 0.6, rH = olive ? bH : dH, rC = olive ? bC : dC;
  const rich = until(two0 ? toHex(dark ? Math.max(0.27, sL) : Math.min(sL, 0.33), sC, sH) : fights ? deep : dark ? toHex(0.27, Math.min(rC * 0.7, 0.07), rH) : bC < 0.025 ? toHex(0.21, Math.min(bC, 0.008), bH) : calm ? deep : toHex(0.37, Math.min(Math.max(rC * 0.85, 0.03), 0.1), rH), '#ffffff', 8, -1);
  const glow = two0 ? until(bC < 0.04 ? toHex(0.88, bC, bH) : brand, rich, 5, 1) : until(sC > 0.06 && !fights ? toHex(Math.max(0.84, toOklch(second)[0]), Math.min(sC, 0.13), sH) : toHex(0.87, Math.min(bC, 0.09), bH), rich, 6, 1);
  const tone = dark ? soft : paper ? soft : toHex(0.945, Math.min(bC * 0.35, 0.035), bH);
  return { ...own, rich, glow, tone, hot, onHot, bg, soft, ink, block, onBlock, spark, muted, deep, onDeep, accent, onAccent, pop, onPop,
    link, deepLink: until(toHex(Math.max(bL, 0.72), bC, bH), deep, 4.6, 1), deepPop: until(toOklch(pop)[1] < 0.03 && bC > 0.03 ? accent : pop, deep, 4.6, 1) };
}

export const cssVars = p => Object.entries(p).map(([k, v]) => `--${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}:${v}`).join(';');

// Color words people type in the form, so the very first paint already uses their color.
const WORDS = { 'sage green': '#8a9f7b', 'mint green': '#8fcfb4', 'olive green': '#66702c', 'lime green': '#8fbf26', 'navy blue': '#17305c', 'coral pink': '#e86a55', 'dusty rose': '#c9667c', 'forest green': '#1f4d33', 'burnt orange': '#b9501c', 'baby blue': '#8fbfe0', 'royal blue': '#2450b5', 'hot pink': '#e0368c', mustard: '#d9a521', terracotta: '#b5573a', charcoal: '#2f3338', mint: '#8fcfb4', sage: '#8a9f7b', black: '#1b1b1d', white: '#e9ebee', gray: '#5c6470', grey: '#5c6470', silver: '#8b939e', navy: '#17305c', blue: '#1f5fbf', 'light blue': '#5aa7dd', teal: '#0f766e', turquoise: '#12949b', aqua: '#12949b', green: '#2c7a3f', 'dark green': '#1d4d33', olive: '#66702c', lime: '#8fbf26', yellow: '#f2c318', gold: '#c79a2f', orange: '#e0661c', coral: '#e86a55', red: '#c3272b', maroon: '#6f1d2c', burgundy: '#6f1d2c', pink: '#d9588f', rose: '#c9667c', purple: '#6b3fa0', lavender: '#9a86c9', brown: '#6b4327', tan: '#b08d64', beige: '#b8a180', cream: '#c9b48d', copper: '#a85f36' };
export function colorsFromText(t) {
  const found = [...String(t || '').matchAll(/#[0-9a-f]{6}\b/gi)].map(m => [m.index, m[0].toLowerCase()]);
  let s = String(t || '').toLowerCase();
  for (const w of Object.keys(WORDS).sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`\\b${w}\\b`), m = re.exec(s);
    if (m) { found.push([m.index, WORDS[w]]); s = s.replace(re, x => ' '.repeat(x.length)); }
  }
  return found.sort((a, b) => a[0] - b[0]).map(f => f[1]);
}

/* ---------- the customer's logo ---------- */
// Reads a small RGBA copy: up to three real colors by how much of the logo they cover, and the ground the logo needs behind it.
export function logoInfo(px, w, h) {
  const at = i => [px[i], px[i + 1], px[i + 2]], hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const corners = [0, w - 1, w * (h - 1), w * h - 1].map(i => i * 4), solid = corners.every(i => px[i + 3] > 200), near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 48;
  const back = solid && corners.every(i => near(at(i), at(0))) ? at(0) : null, backC = back ? toOklch(hex(back)) : null, pts = [];
  // A plain white, gray or black background isn't part of the logo. A colored one is.
  for (let i = 0; i < w * h * 4; i += 4) { if (px[i + 3] < 128) continue; const c = at(i); if (back && backC[1] < 0.04 && near(c, back)) continue; pts.push(toOklch(hex(c))); }
  if (!pts.length) return null;
  const colors = [], left = pts.filter(p => p[1] > 0.065 && p[0] > 0.2 && p[0] < 0.96), bright = left.length; let pool = left;
  const gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 360 - d); };
  while (colors.length < 3 && pool.length) {
    const bins = Array(24).fill(0); for (const p of pool) bins[Math.floor(p[2] / 15) % 24]++;
    const sum = i => bins[(i + 23) % 24] + bins[i] * 1.5 + bins[(i + 1) % 24], top = bins.map((_, i) => i).reduce((a, i) => sum(i) > sum(a) ? i : a), mid = top * 15 + 7.5;
    const group = pool.filter(p => gap(p[2], mid) <= 24); if (group.length < Math.max(6, pts.length * 0.03, bright * 0.08)) break;
    // The strongest half shows the true color; the rest is soft edges.
    const best = group.sort((a, b) => b[1] - a[1]).slice(0, Math.ceil(group.length / 2)), m = k => best.map(p => p[k]).sort((a, b) => a - b)[best.length >> 1];
    colors.push(toHex(m(0), m(1), m(2))); pool = pool.filter(p => gap(p[2], mid) > 32);
  }
  const dark = pts.filter(p => p[1] <= 0.065 && p[0] < 0.4).length / pts.length;
  if (dark > 0.15 && colors.length < 2) colors.push('#1b1b1d');
  const light = pts.reduce((s, p) => s + p[0], 0) / pts.length > 0.82;
  return { colors, plate: back ? hex(back) : light ? '#1b1b1d' : '#ffffff', clear: !back, light: back ? backC[0] < 0.35 : light };
}
// An SVG logo names its colors, so read them straight from the file.
export function svgInfo(t) {
  const n = {}; for (const m of t.matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) { const c = '#' + (m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1]).toLowerCase(); n[c] = (n[c] || 0) + 1; }
  const all = Object.entries(n).sort((a, b) => b[1] - a[1]).map(x => x[0]), live = all.filter(c => { const [L, C] = toOklch(c); return C > 0.065 && L > 0.2 && L < 0.96; });
  const colors = live.filter((c, i) => !live.slice(0, i).some(o => { const d = Math.abs(toOklch(o)[2] - toOklch(c)[2]); return Math.min(d, 360 - d) < 25; })).slice(0, 3);
  if (colors.length < 2 && all.some(c => toOklch(c)[0] < 0.35)) colors.push('#1b1b1d');
  const light = !!all.length && all.every(c => toOklch(c)[0] > 0.85); return { colors, plate: light ? '#1b1b1d' : '#ffffff', clear: true, light };
}
