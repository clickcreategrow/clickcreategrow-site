// The owner's changes: what the "make it yours" bar gets, and how what it sends back is cleaned.
import { headFace } from './fonts.js';
import { swatches, photoPool } from './render.js';
import { fields } from './spec.js';
import { tidy } from './check.js';

export function panelData(r, base, { google = false, canUpload = false, until = '' } = {}) {
  const pool = photoPool(r.brief, r.spec);
  return { base, edit: r.edit, picks: r.spec.looks.map(l => { const f = headFace(l); return { brand: l.brand, second: l.second, dark: l.dark, paper: l.paper, font: f.id, weight: f.dw, face: f.css }; }), looks: swatches(r.brief),
    services: r.spec.services.items.map(x => x.name), phone: r.edit.phone || r.brief.phone, canUpload, until, google: google && !!r.brief.placeId, wanted: !!r.wanted, isMenu: r.brief.menu,
    photos: [...pool.own, ...pool.stock].map(p => ({ ref: p.ref, src: p.key ? `${base}/media/${p.ref.slice(4)}?w=720` : `${base}/_a/stock/${p.name}-s.webp`, video: !!p.video, alt: p.alt })), stockUsed: !r.brief.media.length, googlePhotos: google && r.brief.googlePhotos, ownOnly: r.brief.ownOnly };
}

// The browser sends its whole list of changes; keep only the shapes we know.
export function cleanEdit(e, r) {
  const s = (v, n) => tidy(String(v ?? ''), n), ok = new Set(fields(r.spec).map(f => f[0])), refs = new Set(photoPool(r.brief, r.spec).all.map(p => p.ref)), out = {};
  if (Number.isInteger(e.pick) && r.spec.looks[e.pick]) out.pick = e.pick;
  if (Number.isInteger(e.look) && swatches(r.brief)[e.look]) out.look = e.look;
  const long = p => /text$|intro$|\.a$/.test(p) ? 600 : 80;
  out.text = Object.fromEntries(Object.entries(e.text || {}).filter(([p, v]) => ok.has(p) && typeof v === 'string' && v.trim()).map(([p, v]) => [p, s(v, long(p))]));
  out.photos = Object.fromEntries(Object.entries(e.photos || {}).filter(([p, v]) => /^(hero|about|s[0-2]|v[0-5]|how|g[0-5])$/.test(p) && refs.has(v)));
  const n = r.spec.services.items.length; out.off = [...new Set((e.off || []).filter(i => Number.isInteger(i) && i >= 0 && i < n))]; if (out.off.length >= n && !(e.added || []).length) out.off.pop();
  out.added = (Array.isArray(e.added) ? e.added : []).slice(0, 12).map(x => s(x, 40)).filter(Boolean);
  if (e.hideGoogle === true) out.hideGoogle = true;
  if (String(e.phone || '').replace(/\D/g, '').length >= 10) out.phone = s(e.phone, 30);
  return out;
}
