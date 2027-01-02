// What visitors send through the forms on a finished site. Saved first, emailed second, so a message is never lost when an email fails.
const line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n), text = (v, n) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
export const KEEP = 90 * 86400_000, TRIES = [1, 5, 25, 120]; // days a message stays with us, and minutes between tries (the last one repeats)
export const MAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i;
// Our own forms, with the names the owner reads, in English also when the visitor used the Spanish pages.
const NAMES = { for: 'About', day: 'Day', time: 'Time', when: 'Day and time', msg: 'Message' }, SKIP = /^(name|phone|email|company|_.*)$/;
const pretty = k => { const s = line(k, 60).replace(/[_-]+/g, ' '); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
const clock = v => { const m = /^(\d\d?):(\d\d)$/.exec(v); return m ? `${+m[1] % 12 || 12}:${m[2]} ${+m[1] < 12 ? 'AM' : 'PM'}` : v; }, date = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(new Date(v + 'T12:00Z')) ? new Date(v + 'T12:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : v;
// form: the fields as sent. Returns { error } or the message. `_labels` holds the words beside each field on the page, for forms built for one site only.
export function readMessage(form) {
  const all = [...form].filter(([, v]) => typeof v === 'string').slice(0, 160), get = k => all.find(x => x[0] === k)?.[1] || ''; let labels = {}; try { labels = JSON.parse(get('_labels').slice(0, 12_000)) || {}; } catch { /* a browser without our script sends none */ }
  if (get('company').trim()) return { trap: true };
  const name = line(get('name'), 80), phone = line(get('phone'), 30), email = line(get('email'), 160), items = [], rows = [];
  if (!name) return { error: 'name' }; const digits = phone.replace(/\D/g, '').length; if (phone ? digits < 10 || digits > 15 : !MAIL.test(email)) return { error: 'phone' };
  for (const [k, v] of all) { if (SKIP.test(k)) continue; const own = line(typeof labels[k] === 'string' ? labels[k] : '', 80);
    if (/^item_\d+$/.test(k)) { const n = Math.min(99, Math.floor(+v)); if (n > 0) items.push(`${n} x ${own || pretty(k)}`); continue; }
    const val = text(v, 3000); if (!val) continue; const label = Object.hasOwn(NAMES, k) ? NAMES[k] : own || pretty(k), had = rows.find(x => x[0] === label), say = date(clock(val)); if (had) had[1] += `, ${say}`; else if (rows.length < 30) rows.push([label, say]); }
  if (items.length) rows.unshift(['Order', items.join('\n')]);
  const words = rows.map(x => x[1]).join(' '), junk = (words.match(/https?:\/\/|www\.|\[url|<a\s/gi) || []).length > 2;
  return { name, phone, email: MAIL.test(email) ? email : '', rows, kind: items.length ? 'order' : get('_kind') === 'booking' || rows.some(x => x[0] === 'Day') ? 'booking' : 'message', es: get('_lang') === 'es', junk };
}
