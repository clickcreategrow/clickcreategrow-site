// Sends a homepage or a full site built by hand to one customer's private page. Nobody sees it until we press the button there.
//   node put.mjs home ./folder "https://.../p/name-abc123/approve?a=..."   the free homepage (the address of the request page)
//   node put.mjs site ./folder "https://.../p/name-abc123/order?a=..."     the full site (the address of the order page)
// Add --check to only look for problems. Keep customers' folders out of this repository: it is public.
import { readdirSync, readFileSync, statSync } from 'node:fs'; import { join, posix } from 'node:path'; import { randomBytes } from 'node:crypto'; import { pathToFileURL } from 'node:url';
import { cleanFile, BIG, MOST } from './src/hand.js';

const walk = (d, at = '') => readdirSync(join(d, at)).filter(n => !n.startsWith('.')).flatMap(n => { const p = at ? `${at}/${n}` : n; return statSync(join(d, p)).isDirectory() ? walk(d, p) : [p]; });
// What would break, or what the page is not allowed to do. files: { name: text or null for pictures }
export function problems(part, files) {
  const out = [], names = Object.keys(files), say = (f, t) => out.push(`${f}: ${t}`); if (!names.includes('index.html')) say('index.html', 'missing'); if (names.length > MOST) say('folder', `more than ${MOST} files`);
  for (const f of names) {
    if (!cleanFile(f)) say(f, 'this name can’t be used. Small letters, numbers and dashes only, and not a name the previews use themselves'); const t = files[f]; if (t === null) continue;
    const there = (raw, what) => { let p; try { p = decodeURI(raw.trim().replace(/&amp;/g, '&')); } catch { return say(f, `${what} "${raw}" is not an address`); } if (/^(#|data:|tel:|mailto:|sms:|blob:|%23|javascript:void)/i.test(p)) return; if (/^(https?:)?\/\//i.test(p)) { if (what !== 'link') say(f, `loads ${p} from another website, which is blocked. Put the file in the folder`); return; }
      if (p.startsWith('/')) return say(f, `${what} "${p}" starts with /. Use an address relative to the page`); const q = posix.normalize(posix.join(posix.dirname(f), p.replace(/[?#].*$/, '') || posix.basename(f))); if (q.startsWith('..')) return say(f, `${what} "${p}" points outside the folder`);
      if (!names.includes(q.replace(/\/$/, '')) && !names.includes(posix.join(q, 'index.html'))) { if (part === 'home' && what === 'link') return; say(f, `${what} "${p}" does not exist`); } };
    if (/\.(html|css)$/.test(f)) for (const m of t.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) there(m[1], 'file');
    if (!f.endsWith('.html')) continue;
    for (const m of t.matchAll(/<(a|link|img|script|source|video|iframe)\b[^>]*?\s(href|src|poster)="([^"]*)"/gi)) { const tag = m[1].toLowerCase(); if (tag === 'iframe' || /rel="canonical"/.test(m[0])) continue; there(m[3], tag === 'a' ? 'link' : 'file'); }
    for (const m of t.matchAll(/\ssrcset="([^"]*)"/gi)) for (const x of m[1].split(',')) if (x.trim()) there(x.trim().split(/\s+/)[0], 'file');
    if (!/<meta[^>]+name="?viewport/i.test(t)) say(f, 'no viewport line, so it will look tiny on phones'); if (!/<title>[^<]{3,}/i.test(t)) say(f, 'no title'); if (!/<html[^>]+lang=/i.test(t)) say(f, 'no language'); if (!/<meta[^>]+name="description"/i.test(t)) say(f, 'no description'); if ((t.match(/<h1\b/gi) || []).length !== 1) say(f, 'needs exactly one h1');
    for (const m of t.matchAll(/<img\b[^>]*>/gi)) if (!/\salt=/i.test(m[0])) say(f, `picture without alt: ${m[0].slice(0, 80)}`);
    for (const m of t.matchAll(/<form\b[^>]*>([^]*?)<\/form>/gi)) { if (!/data-message/.test(m[0].slice(0, m[0].indexOf('>')))) say(f, 'a form without data-message sends nothing'); else if (!/name="name"/.test(m[1]) || !/name="(phone|email)"/.test(m[1])) say(f, 'the form needs the fields name, and phone or email'); }
    if (/lorem ipsum|\[(your|business)|TODO|XXX/i.test(t)) say(f, 'leftover filler text'); if (/\u2014/.test(t)) say(f, 'a long dash in the text');
  }
  return [...new Set(out)];
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [part, dir, link] = process.argv.slice(2).filter(x => x !== '--check'), only = process.argv.includes('--check'); if (!['home', 'site'].includes(part) || !dir || !link && !only) { console.error('node put.mjs home|site FOLDER "LINK OF THE REQUEST OR ORDER PAGE"'); process.exit(2); }
  const names = walk(dir), files = Object.fromEntries(names.map(n => [n, /\.(html|css|js)$/.test(n) ? readFileSync(join(dir, n), 'utf8') : null])), bad = problems(part, files); for (const n of names) if (statSync(join(dir, n)).size > BIG) bad.push(`${n}: over 25 MB`); for (const n of names) if (!statSync(join(dir, n)).size) bad.push(`${n}: empty`);
  if (bad.length) { console.error(`Not sent. Fix these first:\n- ${bad.join('\n- ')}`); process.exit(1); } if (only) { console.log(`${names.length} files, no problems.`); process.exit(0); }
  const u = new URL(link), base = u.origin + u.pathname.replace(/\/(approve|order)\/?$/, ''), a = u.searchParams.get('a'), v = randomBytes(6).toString('hex'), q = `a=${a}&part=${part}&v=${v}`;
  const ask = async (path, o) => { for (let i = 0; ; i++) { const r = await fetch(base + path, o).catch(e => ({ ok: false, status: 0, json: async () => ({ error: e.message }) })), j = await r.json().catch(() => ({})); if (r.ok && j.ok) return j; if (i < 2 && (r.status === 0 || r.status >= 500)) continue; console.error(`Not sent: ${r.status} ${j.error || ''} ${(j.files || []).join(', ')}`); process.exit(1); } };
  for (const n of names) await ask(`/hand/file?${q}&name=${encodeURIComponent(n)}`, { method: 'PUT', body: readFileSync(join(dir, n)) });
  const done = await ask(`/hand/done?${q}`, { method: 'POST', body: JSON.stringify({ files: names }) }); console.log(`${names.length} files sent. Look at it and press the button: ${done.look}`);
}
