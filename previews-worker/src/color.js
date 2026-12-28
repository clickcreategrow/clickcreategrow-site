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

export function palette({ brand, second, dark = false }) {
  if (!isHex(brand)) brand = '#1f4e79';
  if (!isHex(second)) second = brand;
  const [bL, bC, bH] = toOklch(brand), [, sC, sH] = toOklch(second);
  const tint = Math.min(bC, 0.02);
  const bg = dark ? toHex(0.17, tint * 0.5, bH) : '#ffffff';
  const soft = dark ? toHex(0.225, tint * 0.6, bH) : toHex(0.965, Math.min(bC * 0.12, 0.014), bH);
  const ink = dark ? toHex(0.965, tint * 0.25, bH) : toHex(0.2, tint, bH);
  const muted = until(toHex(dark ? 0.76 : 0.46, tint * 0.8, bH), soft, 4.6, dark ? 1 : -1);
  const deep = dark ? toHex(0.125, tint * 0.5, bH) : toHex(0.235, Math.min(bC * 0.45, 0.06), bH);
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
  if (contrast(two, accent) < 1.15) two = toHex(dark ? 0.35 : 0.9, Math.min(sC * 0.5, 0.07), sH);
  const [pop, onPop] = fill(two);
  return { bg, soft, ink, muted, deep, onDeep, accent, onAccent, pop, onPop,
    link: until(accent, soft, 4.6, dark ? 1 : -1), deepLink: until(toHex(Math.max(bL, 0.72), bC, bH), deep, 4.6, 1) };
}

export const cssVars = p => Object.entries(p).map(([k, v]) => `--${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}:${v}`).join(';');

// Color words people type in the form, so the very first paint already uses their color.
const WORDS = { black: '#1b1b1d', white: '#e9ebee', gray: '#5c6470', grey: '#5c6470', silver: '#8b939e', navy: '#17305c', blue: '#1f5fbf', 'light blue': '#5aa7dd', teal: '#0f766e', turquoise: '#12949b', aqua: '#12949b', green: '#2c7a3f', 'dark green': '#1d4d33', olive: '#66702c', lime: '#8fbf26', yellow: '#f2c318', gold: '#c79a2f', orange: '#e0661c', coral: '#e86a55', red: '#c3272b', maroon: '#6f1d2c', burgundy: '#6f1d2c', pink: '#d9588f', rose: '#c9667c', purple: '#6b3fa0', lavender: '#9a86c9', brown: '#6b4327', tan: '#b08d64', beige: '#b8a180', cream: '#c9b48d', copper: '#a85f36' };
export function colorsFromText(t) {
  const found = [...String(t || '').matchAll(/#[0-9a-f]{6}\b/gi)].map(m => [m.index, m[0].toLowerCase()]);
  let s = String(t || '').toLowerCase();
  for (const w of Object.keys(WORDS).sort((a, b) => b.length - a.length)) {
    const re = new RegExp(`\\b${w}\\b`), m = re.exec(s);
    if (m) { found.push([m.index, WORDS[w]]); s = s.replace(re, x => ' '.repeat(x.length)); }
  }
  return found.sort((a, b) => a[0] - b[0]).map(f => f[1]);
}
