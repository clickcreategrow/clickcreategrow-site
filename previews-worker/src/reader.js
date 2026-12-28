// Reads the owner's current website (for facts and colors) and the sites they like (for look only).
// Google and social links are skipped: their terms don't allow copying content from them.
const SKIP = /(^|\.)(google\.[a-z.]+|goo\.gl|g\.co|g\.page|facebook\.com|instagram\.com|yelp\.com|tiktok\.com|x\.com|linkedin\.com|nextdoor\.com|youtube\.com)$/i;
export function siteUrl(s) {
  const t = String(s || '').trim(); if (!t || /\s/.test(t) || !/\.[a-z]{2,}/i.test(t)) return null;
  try { const u = new URL(/^https?:/i.test(t) ? t : 'https://' + t); return /^https?:$/.test(u.protocol) && /[a-z]/i.test(u.hostname.split('.').pop()) && !u.port && !SKIP.test(u.hostname) ? u.href : null; } catch { return null; }
}
const strip = h => h.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|&#8217;/g, "'").replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
async function text(url, max, ms) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 (compatible; SitePreviewBuilder/1.0)', accept: 'text/html,text/css' }, redirect: 'follow' });
  if (!r.ok || !/text\/(html|css)/.test(r.headers.get('content-type') || '')) throw new Error('unreadable');
  const rd = r.body.getReader(), d = new TextDecoder(); let s = '';
  while (s.length < max) { const { done, value } = await rd.read(); if (done) break; s += d.decode(value, { stream: true }); }
  rd.cancel().catch(() => {}); return { s, url: r.url };
}
export async function readSite(link, { wantText }) {
  const url = siteUrl(link); if (!url) return null;
  try {
    const { s: h, url: at } = await text(url, 600_000, 4000);
    const css = [...h.matchAll(/<link\b[^>]*rel=["']?stylesheet[^>]*>/gi)].map(m => /href=["']([^"']+)/i.exec(m[0])?.[1]).filter(Boolean).slice(0, 2);
    const sheets = await Promise.all(css.map(c => text(new URL(c.replace(/&amp;/g, '&'), at).href, 300_000, 2500).then(x => x.s).catch(() => '')));
    const count = {}; for (const m of (h + sheets.join(' ')).matchAll(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi)) { const c = (m[1].length === 3 ? [...m[1]].map(x => x + x).join('') : m[1]).toLowerCase(); count[c] = (count[c] || 0) + 1; }
    const fonts = [...new Set([...sheets.join(' ').matchAll(/font-family:\s*["']?([A-Za-z0-9 ]{3,30})/g)].map(m => m[1].trim()).filter(f => !/^(inherit|var|sans|serif|system|arial)/i.test(f)))].slice(0, 3);
    return { url, title: strip(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1] || '').slice(0, 150), desc: strip(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i.exec(h)?.[1] || '').slice(0, 300),
      colors: Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([c]) => '#' + c), fonts, ...(wantText ? { text: strip(h.replace(/^[\s\S]*?<body/i, '<body')).slice(0, 5000) } : {}) };
  } catch { return null; }
}
