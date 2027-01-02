// What the monthly report counts, without cookies and without keeping who anybody is. A visitor is a fingerprint mixed with a word that changes every day,
// so the same person counts once a day and can't be followed from one day to the next.
export const dayOf = at => new Date(at).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const BOT = /bot|crawl|spider|slurp|preview|scan|monitor|facebookexternalhit|whatsapp|curl|wget|python|java\/|go-http|okhttp|axios|node|headless|lighthouse|undici/i;
export const person = request => { const ua = request.headers.get('user-agent') || ''; return ua.length > 20 && !BOT.test(ua) && !/prefetch|prerender/i.test(`${request.headers.get('sec-purpose') || ''}${request.headers.get('purpose') || ''}`); };
const FROM = [[/(^|\.)google\./, 'Google'], [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)(facebook\.com|fb\.com)$/, 'Facebook'], [/(^|\.)bing\.com$/, 'Bing'], [/(^|\.)yelp\./, 'Yelp'], [/(^|\.)tiktok\.com$/, 'TikTok'], [/(^|\.)nextdoor\.com$/, 'Nextdoor'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)yahoo\.com$/, 'Yahoo']];
export function cameFrom(ref, host) { let h; try { h = new URL(ref).hostname.toLowerCase(); } catch { return ''; } return h.replace(/^www\./, '') === host ? '' : FROM.find(x => x[0].test(h))?.[1] || 'Other websites'; }
export const TAPS = ['call', 'map', 'text'];

// 9 or 10 in the morning in Florida, on the first of the next month.
export function nextFirst(at) { const [y, m] = dayOf(at).split('-').map(Number); return Date.UTC(y, m, 1, 14); }
const long = d => new Date(d + 'T12:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }), month = d => new Date(d + 'T12:00Z').toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
const back = d => new Date(Date.parse(d + 'T12:00Z') - 86400_000).toISOString().slice(0, 10), days = (a, b) => Math.round((Date.parse(b + 'T12:00Z') - Date.parse(a + 'T12:00Z')) / 86400_000);
// from and to are days; to is the first day that no longer counts.
export function period(from, to) { const last = back(to), whole = from.endsWith('-01') && to.endsWith('-01') && days(from, to) <= 31; return { whole, name: whole ? `in ${month(from)}` : from === last ? `on ${long(from)}` : `from ${long(from)} to ${long(last)}`, days: days(from, to) }; }
// rows: [{ what, n }] for one period.
export function sum(rows) {
  const n = k => rows.find(x => x.what === k)?.n || 0, top = (p, most) => rows.filter(x => x.what.startsWith(p)).sort((a, b) => b.n - a.n).slice(0, most).map(x => [x.what.slice(p.length), x.n]);
  return { visits: n('visit'), pages: n('page'), calls: n('call'), maps: n('map'), texts: n('text'), top: top('p:', 4), from: top('from:', 4) };
}
