// Real places around a city, at their real distance and direction, for the map drawing. Nothing here says the
// business serves them: the page only asks "are you near ...?".
// assets/cities.json: US places of 2,500+ people as [name, latitude, longitude] per state, biggest first (GeoNames, CC BY 4.0).
const W = 300, H = 280, CH = 8, LINE = 20; // the smallest size the map is drawn at, and the label size there
export function nearby(cities, city) {
  const [, name, st] = /^(.+?),\s*([A-Z]{2})$/.exec(String(city || '').trim()) || [], at = cities?.[st]?.find(x => x[0].toLowerCase() === name.toLowerCase());
  if (!at) return null;
  const [, la, lo] = at, k = 69.17 * Math.cos(la * Math.PI / 180), all = [];
  for (const l of Object.values(cities)) l.forEach(([n, a, o], big) => { const x = (o - lo) * k, y = (la - a) * 69, d = Math.hypot(x, y); if (d > 0.8 && d < 45 && n !== at[0]) all.push({ n, x, y, d, big }); });
  // Widen until there is enough to draw, then keep the bigger places whose labels fit without touching.
  const place = R => {
    const px = x => W / 2 + x / R * H * 0.46, py = y => H / 2 + y / R * H * 0.46, box = (p, left) => { const w = p.n.length * CH + 16; return { l: left ? px(p.x) - w : px(p.x) - 6, r: left ? px(p.x) + 6 : px(p.x) + w, t: py(p.y) - LINE / 2 - 2, b: py(p.y) + LINE / 2 + 2 }; };
    const cw = at[0].length * CH * 1.1 / 2 + 14, taken = [{ l: W / 2 - cw, r: W / 2 + cw, t: H / 2 - 10, b: H / 2 + 34 }, ...[1, 2].map(i => { const y = py((R > 18 ? 10 : 5) * i); return { l: W / 2 - 32, r: W / 2 + 32, t: y - 10, b: y + 10 }; })], out = [];
    for (const p of all.filter(p => p.d < R && p.n.length < 20).sort((a, b) => a.big - b.big)) {
      if (out.length === 8) break;
      const left = [p.x < 0, p.x >= 0].find(L => { const q = box(p, L); return q.l > 4 && q.r < W - 4 && q.t > 4 && q.b < H - 4 && !taken.some(z => q.l < z.r && q.r > z.l && q.t < z.b && q.b > z.t); });
      if (left === undefined) continue;
      taken.push(box(p, left)); out.push({ n: p.n, x: +(p.x / R).toFixed(3), y: +(p.y / R).toFixed(3), left, d: p.d });
    }
    return out;
  };
  let R, out;
  for (R of [8, 12, 18, 26, 45]) { out = place(R); if (out.length >= 6 || (out.length >= 3 && R > 8)) break; }
  return out.length < 3 ? null : { city: at[0], r: R, ring: R > 18 ? 10 : 5, pts: out.map(({ d, ...p }) => p), close: [...out].sort((a, b) => a.d - b.d).slice(0, 3).map(p => p.n) };
}
