// Every email we send, all in one frame: our logo on top, one card, one main button. No person's name in the sender or the sign-off.
// Customers get: their preview, one reminder on its last day (never after buying), one email per purchase, their finished site (only if they bought one).
// The business inbox gets two kinds: a new preview and a new sale. Anything else that reaches it is a problem that needs a person.
import { asksOf, OPEN_LINE, NEED_LINE } from './setup.js';
import { esc } from './render.js';
import { dollars, usd, buildPrice } from './prices.js';
import { DAYS, EDIT_DAYS, doneBy } from './setup.js';
import { aiOn } from './hand.js';
import { sitePages } from './trades.js';

const INK = '#16161a', GREY = '#5c6470', LINE = '#e3e6ea', BLUE = '#2563EB', FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif", HOME = 'https://clickcreategrow.com';
const p = (html, css = '') => `<p style="margin:0 0 16px;${css}">${html}</p>`, h2 = t => `<h2 style="margin:32px 0 10px;font:700 19px/1.3 ${FONT};color:${INK}">${esc(t)}</h2>`;
const button = ([label, url]) => `<table role="presentation" cellpadding="0" cellspacing="0" class="btn" style="margin:24px 0"><tr><td align="center" bgcolor="${BLUE}" style="border-radius:8px"><a href="${esc(url)}" style="display:block;padding:15px 30px;font:700 17px/1.2 ${FONT};color:#ffffff;text-decoration:none">${esc(label)}</a></td></tr></table>`;
const quiet = ([label, url]) => p(`<a href="${esc(url)}" style="color:${BLUE}">${esc(label)}</a>`);
// The picture of their home page. It loads from an address nobody can guess: sent along as a file, Gmail listed it as a "noname" attachment.
const picture = (r, url, on) => on && r.pic ? `<a href="${esc(url)}" style="display:block;margin:24px 0 0"><img src="${esc(`${r.origin}/picture/${r.pic}.jpg`)}" width="536" alt="The home page of ${esc(r.brief.business)}" style="display:block;width:100%;height:auto;border:1px solid ${LINE};border-radius:10px"></a>` : '';
// Label on the left, answer on the right, like a form somebody filled in. Empty answers are left out.
const facts = rows => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.filter(x => x[1]).map(([a, b, url]) => `<tr><td valign="top" width="118" style="padding:7px 14px 7px 0;font:15px/1.45 ${FONT};color:${GREY}">${esc(a)}</td><td valign="top" style="padding:7px 0;font:600 15px/1.45 ${FONT};color:${INK};word-break:break-word">${url ? `<a href="${esc(url)}" style="color:${BLUE}">${esc(b)}</a>` : esc(b).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`;
const cell = `border-top:1px solid ${LINE};padding:13px 0;font:16px/1.45 ${FONT};color:${INK}`, line = (a, b, small, big) => `<tr><td valign="top" style="${cell}">${big ? `<b>${esc(a)}</b>` : esc(a)}${small ? `<br><span style="font-size:14px;color:${GREY}">${esc(small)}</span>` : ''}</td><td align="right" valign="top" style="${cell}${big ? ';font-size:20px' : ''}"><b>${esc(b)}</b></td></tr>`;
const bill = c => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${c.lines.filter(l => !l.every).map(l => line(named(l), dollars(l.total), 'one time')).join('')}${line('Paid today', dollars(c.today), '', true)}${later(c).map(l => line(named(l), dollars(l.total), 'every month')).join('')}${c.monthly ? line('Every month', dollars(c.monthly), LATER) : ''}</table>`;
const later = c => { const m = c.lines.filter(l => l.every); return m.length > 1 ? m : []; }; // one monthly thing is the same as the monthly total, so it is not listed twice
const LATER = 'starting the day the site goes live', named = l => l.qty > 1 ? `${l.name}s x ${l.qty}` : l.name;
const tel = x => `tel:${String(x || '').replace(/[^\d+]/g, '')}`;
const frame = (title, inner, foot, call = '', legal = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(title)}</title><style>@media(max-width:520px){.out{padding:0!important}.card{border-radius:0!important;border-left:0!important;border-right:0!important}.in{padding:26px 20px 14px!important}.top{padding:20px 20px 0!important}.btn,.btn td{width:100%!important}}</style></head>
<body style="margin:0;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f4f5f7"><tr><td align="center" class="out" style="padding:32px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;border:1px solid ${LINE};border-radius:14px">
<tr><td class="top" style="padding:26px 32px 0"><a href="${HOME}"><img src="cid:logo" width="196" height="24" alt="ClickCreateGrow" style="display:block;width:196px;height:auto;border:0;font:700 20px/1.2 ${FONT};color:${INK}"></a></td></tr>
<tr><td class="in" style="padding:28px 32px 18px;font:16px/1.6 ${FONT};color:${INK}"><h1 style="margin:0 0 16px;font:700 26px/1.25 ${FONT};color:${INK}">${esc(title)}${call && ` &middot; <a href="${tel(call)}" style="color:${BLUE};white-space:nowrap">${esc(call)}</a>`}</h1>${inner}</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td align="center" style="padding:20px 20px 28px;font:13px/1.6 ${FONT};color:${GREY}">${foot ? esc(foot) + '<br>' : ''}<a href="${HOME}" style="color:${GREY}">ClickCreateGrow</a>${legal}</td></tr></table></td></tr></table></body></html>`;
const plain = l => l.filter(Boolean).join('\n\n'), first = b => (b.name || '').trim().split(/\s+/)[0], city = b => (b.city || '').split(',')[0];
// The booking page, already filled in with what we know. website: their preview, so it is in the calendar when the phone rings.
const talk = (env, r) => { if (!env.BOOK_URL) return null; const u = new URL(env.BOOK_URL), b = r.brief; for (const [k, v] of [['name', b.name], ['email', b.email], ['business', b.business], ['business-type', b.trade], ['website', `${r.origin}/?k=${r.key}`]]) if (v) u.searchParams.set(k, v); return ['Book a call', u.href]; };
const day = at => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' });
// The same date next month, or that month's last day, which is also how Stripe bills.
export const monthAfter = at => { const d = new Date(at), n = new Date(at); n.setUTCDate(1); n.setUTCMonth(d.getUTCMonth() + 1); n.setUTCDate(Math.min(d.getUTCDate(), new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).getUTCDate())); return +n; };

// The whole price in one breath, the same in every email.
const offer = r => `It is ${dollars(buildPrice(r))} once for your whole site, with every page your business needs. Then ${dollars(usd('web'))} a month to run it, starting the day your site goes live. There is no contract.`;
export function readyMessage(env, r, until, pic) {
  const b = r.brief, url = `${r.origin}/?k=${r.key}`, book = talk(env, r), rest = sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).filter(n => n !== 'Home').join(', ');
  const hi = `Hi ${first(b)}, here is the home page we made for ${b.business}. Open it on your phone and tap around.`, stay = `It is private, and it stays up until ${until}. Don’t like it? You owe nothing.`, buy = ['Get this website', `${r.origin}/buy?k=${r.key}`], like = `${offer(r)}${rest && aiOn(env) ? ` Then we build your other pages: ${rest}.` : ''}`, got = r.paid, change = 'Tell us in the box at the bottom of your preview, or reply to this email. We save it, and make all your changes right after you sign up, before your site goes online.';
  return { subject: `Your website preview for ${b.business}`, text: plain([hi, url, !got && stay, !got && `Like it? ${like}\n${buy.join(': ')}`, `Want something changed? ${change}`, book && `${book[0]}: ${book[1]}`, 'ClickCreateGrow']),
    html: frame('Your website preview is ready', p(esc(hi)) + picture(r, url, pic) + button(['See my website', url]) + (book ? quiet(book) : '') + (got ? '' : p(esc(stay)) + h2('Like it?') + p(esc(like)) + button(buy)) + h2('Want something changed?') + p(esc(change))) };
}

// Their free preview is about to come down. This one counts as advertising, so it carries our mailing address and a way to stop it.
export function lastDayMessage(env, r, ends, pic, stop) {
  const b = r.brief, name = first(b), url = `${r.origin}/buy?k=${r.key}`, at = new Date(ends).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', timeZone: 'America/New_York' }).replace(' at ', ' at about '), book = talk(env, r);
  const hi = `${name ? `Hi ${name}, the` : 'The'} free home page we made for ${b.business} comes down on ${at} Eastern time.`, keep = `To keep it, get your website before then. ${offer(r)} We make any changes you want, build your other pages and put it online at your own web address.`, no = 'Not for you? You do not have to do anything. You owe nothing.', where = env.MAIL_ADDRESS || '[Mailing address goes here]';
  return { subject: `Last day of your free preview for ${b.business}`, text: plain([hi, keep, `Get this website: ${url}`, book && `${book[0]}: ${book[1]}`, no, `ClickCreateGrow, ${where}`, `Stop these reminders: ${stop}`]), ...(stop.startsWith('https:') ? { headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}),
    html: frame('Last day of your free preview', p(esc(hi)) + picture(r, `${r.origin}/?k=${r.key}`, pic) + p(esc(keep), 'margin-top:24px') + button(['Get this website', url]) + (book ? quiet(book) : '') + p(esc(no), `color:${GREY}`), '', '', `<br>${esc(where)}<br><a href="${esc(stop)}" style="color:${GREY}">Unsubscribe</a>`) };
}

// One email per purchase, whatever they bought. It never asks them to send anything back: the one button opens the short form.
export function paidMessage(env, r, c) {
  const b = r.brief, name = first(b), web = c.lines.some(l => l.key === 'web'), book = talk(env, r), due = doneBy(r), by = due ? `, by ${day(due)}` : '', url = `${r.origin}/setup?k=${r.key}`, sent = !!r.setup?.sent;
  const hi = `Thank you${name ? `, ${name}` : ''}. Your payment went through${web ? `, and we are getting started on the full site for ${b.business}` : ' and we are getting started'}.`, pages = web && aiOn(env) ? `Your pages: ${sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).join(', ')}.` : '';
  const ask = sent ? `We have your answers${web ? `, and your site will be live within ${DAYS} days${by}. We email you the link` : ''}. If something changed, you can edit them.` : `Answer a few quick questions about what you bought. It takes about 3 minutes, and we only ask what we do not know yet.${web ? ` Your site will be live within ${DAYS} days${by}, so the sooner you answer, the better. If it is not, your first month is free.` : ''} If you already did it, you are done.`, go = [sent ? 'See my answers' : 'Finish setting up', url];
  const after = web ? 'We make your changes, build your other pages and set up your web address. When your site is online, you get one more email with the link.' : 'You see it before anything is final.', end = c.monthly ? `Your ${dollars(c.monthly)} a month has not started. It starts the day your site goes live, and we email you that day. There is no contract. To cancel, just reply to this email.` : '';
  return { subject: `You are all set${name ? `, ${name}` : ''}`,
    text: plain([hi, ask, `${go[0]}: ${url}`, ['What you got', ...c.lines.filter(l => !l.every).map(l => `${named(l)}: ${dollars(l.total)} one time`), `Paid today: ${dollars(c.today)}`, ...later(c).map(l => `${named(l)}: ${dollars(l.total)} every month`), ...(c.monthly ? [`Every month: ${dollars(c.monthly)}, ${LATER}`] : [])].join('\n'), pages, `What happens next\n${after}`, book && `${book[0]}: ${book[1]}`, end, 'ClickCreateGrow']),
    html: frame('You are all set', p(esc(hi)) + p(esc(ask)) + button(go) + (book ? quiet(book) : '') + h2('What you got') + bill(c) + (pages ? p(esc(pages), 'margin-top:16px') : '') + h2('What happens next') + p(esc(after)) + (end ? p(esc(end), `color:${GREY}`) : '')) };
}
// Only for someone who paid for a website and whose site is finished. Their own address, the real site, and nothing to do.
// again: they had the ready email before, so this one only says the address works now.
export function liveMessage(env, r, url, pic, domain, again, box) {
  const { done, other, need, open } = again ? { done: [], other: [], need: [], open: [] } : asksOf(r.full), ul = a => `<ul style="margin:0 0 16px;padding-left:22px">${a.map(x => `<li style="margin:0 0 6px">${esc(x)}</li>`).join('')}</ul>`, form = `${r.origin}/setup?k=${r.key}`, all = !need.length && !open.length;
  const mine = domain ? boxLine(box) : null, pay = planLine(env, r), b = r.brief, name = first(b), at = domain || url.replace(/^https?:\/\/|\/.*$/g, ''), your = name ? `Hi ${name}, your` : 'Your', hi = domain ? `${your} website is ${all && !again ? 'finished and ' : ''}online at ${at}.` : all ? `${your} website is finished. Have a look.` : `${your} website is ready to look at. A few things are still open, they are listed below.`, title = domain ? 'Your website is live' : 'Your website is ready';
  const part = (t, a, l, go) => a.length ? h2(t) + (l ? p(esc(l)) : '') + ul(a) + (go ? quiet(go) : '') : '', flatPart = (t, a, l, go) => a.length && [`${t}:`, l, ...a.map(x => `- ${x}`), go && go.join(': ')].filter(Boolean).join('\n'), parts = [['Changes we made', done], ['Done a different way', other], ['We need this from you', need, NEED_LINE, ['Open my form', form]], ['Still open', open, OPEN_LINE]];
  return { subject: `${title}, ${name || b.business}`, text: plain([hi, url, ...parts.map(x => flatPart(...x)), mine && mine.join('\n'), pay && pay.flat, changeLine(r).flat, 'ClickCreateGrow']), html: frame(title, p(domain ? `${esc(hi.slice(0, -at.length - 1))}<b>${esc(at)}</b>.` : esc(hi)) + picture(r, url, pic) + button(['Visit my website', url]) + parts.map(x => part(...x)).join('') + (mine ? h2(mine[0]) + p(esc(mine[1])) : '') + (pay ? pay.html : '') + changeLine(r).html) };
}
// The monthly plan, in the email that says their site is live: how much, from which day, and how to stop it.
const planLine = (env, r) => {
  const w = r.plan; if (!w?.first || !r.paid.cart.monthly) return null; const much = `${dollars(r.paid.cart.monthly)} a month`, from = day(w.first), own = env.MANAGE_URL;
  const t = `${w.free ? `Your first month is free${w.late ? `, because we took longer than ${DAYS} days` : ''}. Your ${much} starts on ${from}` : `Your ${much} starts today`}, on the card or bank account you paid with, and repeats every month until you cancel.`, stop = own ? 'You can change your card or cancel anytime.' : 'To cancel, just reply to this email.';
  return { flat: `Your plan\n${t} ${stop}${own ? `\nManage my plan: ${own}` : ''}`, html: h2('Your plan') + p(esc(`${t} ${stop}`) + (own ? ` <a href="${esc(own)}" style="color:${BLUE}">Manage my plan</a>` : '')) };
};
// Their new email at their own address. Cloudflare carries it, and only they can press the button that turns it on.
const boxLine = b => !b?.at || b.loop ? null : b.on && !b.moved ? ['Your new email', `${b.at} works. What people send there arrives at ${b.to}.`] : ['Turn on your new email', `${b.at} will send everything to ${b.to}. Look there for an email from Cloudflare, the company that carries it, and press the button inside. That turns it on.`];
const changeLine = r => { const url = `${r.origin}/changes?k=${r.key}`, t = `Small changes are part of your plan. Tell us what you want and we do it within ${EDIT_DAYS} business days.`; return { url, flat: `Want something changed? ${t}\n${url}`, html: h2('Want something changed?') + p(esc(t)) + quiet(['Ask for a change', url]) }; };
// After a small change they asked for. asks: what came of it, in the same words as on their page.
export function changedMessage(env, r, url, asks) {
  const { done, other, need, open } = asksOf({ status: 'ready', requests: asks }), in1 = done.length + other.length, title = in1 ? need.length + open.length ? 'Your website is updated' : 'Your change is on your site' : need.length ? 'We need something for your change' : 'We are still on your change', name = first(r.brief), more = changeLine(r).url;
  const hi = `${name ? `Hi ${name}, ` : ''}${in1 ? 'here is what we did.' : need.length ? 'we can’t finish this without you.' : 'this one takes us a little longer. You do not have to do anything.'}`, line = hi[0].toUpperCase() + hi.slice(1), parts = [['Done', done], ['Done a different way', other], ['We need this from you', need], [in1 || need.length ? 'Still working on' : 'Your change', open]].filter(x => x[1].length), go = in1 ? ['See my website', url] : need.length ? ['Send it to us', more] : ['See my website', url];
  return { subject: `${title}, ${name || r.brief.business}`, text: plain([line, ...parts.map(([t, a]) => [`${t}:`, ...a.map(x => `- ${x}`)].join('\n')), go.join(': '), `Ask for another change: ${more}`, 'ClickCreateGrow']),
    html: frame(title, p(esc(line)) + parts.map(([t, a]) => h2(t) + `<ul style="margin:0 0 16px;padding-left:22px">${a.map(x => `<li style="margin:0 0 6px">${esc(x)}</li>`).join('')}</ul>`).join('') + button(go) + (go[1] === more ? '' : quiet(['Ask for another change', more]))) };
}
// Once a month, only numbers we counted ourselves. d comes from reportData in index.js.
export function reportMessage(env, r, d, test) {
  const { p: when, now: n, before: b } = d, month = when.whole ? when.name.slice(3) : '', title = when.whole ? `Your website in ${month}` : 'Your website so far', more = changeLine(r).url, num = x => x.toLocaleString('en-US'), was = k => b ? `${num(b[k])} the month before` : '';
  const hi = `${first(r.brief) ? `Hi ${first(r.brief)}, here` : 'Here'} is how ${d.link.startsWith(r.origin) ? 'your website' : new URL(d.link).hostname} did ${when.name}.`, rows = [['Visits', n.visits, [was('visits'), 'Each person counts once a day'].filter(Boolean).join('. ')], ['Taps on your phone number', n.calls, was('calls')], ['Messages sent to you', n.messages, was('messages')], ...(n.maps ? [['Taps on your address', n.maps, was('maps')]] : []), ...(n.texts ? [['Taps to text you', n.texts, was('texts')]] : []), ['Pages opened', n.pages, was('pages')]];
  const list = (t, a) => a.length ? h2(t) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${a.map(([x, c]) => line(x === 'Home' ? 'Home page' : x, num(c))).join('')}</table>` : '', flatList = (t, a) => a.length && [`${t}:`, ...a.map(([x, c]) => `${x === 'Home' ? 'Home page' : x}: ${num(c)}`)].join('\n'), tip = n.visits < 20 ? 'Want more visits? Put your web address on your Instagram, your Facebook page, your cards and your truck.' : '';
  return { subject: `${title}: ${num(n.visits)} ${n.visits === 1 ? 'visit' : 'visits'}`, text: plain([test && 'Only you got this one.', hi, rows.map(x => `${x[0]}: ${num(x[1])}${x[2] ? ` (${x[2]})` : ''}`).join('\n'), flatList('Most opened', n.top), flatList('Where they came from', n.from), d.changes.length && ['Changes we made:', ...d.changes.map(x => `- ${x}`)].join('\n'), tip, `See my website: ${d.link}`, `Ask for a change: ${more}`, 'ClickCreateGrow']),
    html: frame(title, (test ? p('<b>Only you got this one. They get theirs on the first of the month.</b>', 'color:#b42318') : '') + p(esc(hi)) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${rows.map((x, i) => line(x[0], num(x[1]), x[2], !i)).join('')}</table>` + list('Most opened', n.top) + list('Where they came from', n.from) + (d.changes.length ? h2('Changes we made') + `<ul style="margin:0 0 16px;padding-left:22px">${d.changes.map(x => `<li style="margin:0 0 6px">${esc(x)}</li>`).join('')}</ul>` : '') + (tip ? p(esc(tip), 'margin-top:24px') : '') + button(['See my website', d.link]) + quiet(['Ask for a change', more])) };
}

/* ---------- to the business inbox ---------- */
// Same order every time: who it is and how to reach them (the phone number is in the title, tap to call), then the details, then one button.
const reach = b => [['Name', b.name], ['Email', b.email, `mailto:${b.email}`], ['Phone', b.phone || 'not given', b.phone && tel(b.phone)]], flat = rows => rows.filter(x => x[1]).map(x => `${x[0]}: ${x[1]}`).join('\n');
const headline = (what, b) => `${what}: ${b.business}${city(b) ? ` (${city(b)})` : ''}`, REPLY = 'Reply to this email to reach them.';
export function newPreviewMessage(r, { until, title, why, go, pic }) {
  const b = r.brief, f = r.form || {}, head = headline(title || 'New preview', b), open = !!title; // a title means a person has to do something, so it gets a button
  const rows = [['Business', b.business], ['Google', b.placeId ? 'picked from Google' : 'typed in'], ['What they do', b.trade], ['City', b.city], ...reach(b), ['Logo', b.logoKey ? 'sent' : 'none'], ['Photos', b.media?.length ? `${b.media.length} sent` : 'none'], ['Website now', b.link || 'none'], ['Colors', f.colors?.text], ['About them', f.about], ['Also wants', (f.addons || []).map(x => `${x.title} (${x.price})`).join(', ')], ['Google Maps', b.placeId ? 'Open it' : '', `https://www.google.com/maps/place/?q=place_id:${b.placeId}`], ['Preview until', until], ['Preview', open ? '' : 'Open their website', go[1]]];
  return { subject: head + (b.phone ? ` · ${b.phone}` : ''), text: plain([why, flat(rows), `${go[0]}: ${go[1]}`, REPLY]), html: frame(head, (why ? p(esc(why)) : '') + facts(rows) + (open ? button(go) : '') + picture(r, go[1], pic), REPLY, b.phone) };
}
export function saleMessage(env, r, c, { odd, test } = {}) {
  const b = r.brief, head = headline(test ? 'TEST ORDER, no money paid' : odd ? 'Check this order' : 'New sale', b), web = c.lines.some(l => l.key === 'web'), url = `${r.origin}/order?a=${r.admin}`, due = doneBy(r), by = due ? ` We promised their site by ${day(due)}.` : '';
  const warn = odd ? `The payment and the order do not match. ${odd} Look at it in Stripe before building.` : test ? 'This is a test order. Nobody paid anything.' : '', rows = [['Business', b.business], ['What they do', b.trade], ['City', b.city], ...reach(b), ['Pages', web && aiOn(env) ? sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).join(', ') : '']];
  const next = r.setup?.sent ? `They already finished their form.${by} All their answers are on the order page.` : `They have a short form to fill in.${by} Their answers and photos show up on the order page.`;
  return { subject: `${head}, ${dollars(c.today)}`, text: plain([warn, flat(rows), [...c.lines.filter(l => !l.every).map(l => `${named(l)}: ${dollars(l.total)} one time`), `Paid today: ${dollars(c.today)}`, ...later(c).map(l => `${named(l)}: ${dollars(l.total)} a month`), ...(c.monthly ? [`Every month: ${dollars(c.monthly)}, ${LATER}`] : [])].join('\n'), next, `The order: ${url}`]),
    html: frame(head, (warn ? p(`<b>${esc(warn)}</b>`, 'color:#b42318') : '') + facts(rows) + h2('What they bought') + bill({ ...c, lines: c.lines.map(l => ({ ...l, name: l.name.replace(/^Your w/, 'W') })) }) + h2('What happens next') + p(esc(next)) + button(['Open the order', url]), REPLY, b.phone) };
}
/* ---------- from a visitor of a finished site to its owner ---------- */
export function visitorMessage(r, m, at, note) {
  const b = r.brief, what = { order: 'New order from your website', booking: 'Someone wants a time', message: 'New message from your website' }[m.kind], foot = m.email ? 'Reply to this email to answer them.' : 'They left no email, so call or text them. A reply to this email does not reach them.';
  const rows = [['Name', m.name], ['Phone', m.phone, m.phone && tel(m.phone)], ['Email', m.email, `mailto:${m.email}`], ...m.rows.map(x => [x[0], x[1]]), ['Language', m.es ? 'They used the Spanish pages' : ''], ['Sent', new Date(at).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' Eastern']], sure = m.kind === 'message' ? '' : 'Nothing is confirmed yet. Tell them yes, or offer another time.';
  return { subject: `${what}: ${m.name}`, text: plain([note, flat(rows), sure, foot]), html: frame(what, (note ? p(`<b>${esc(note)}</b>`, 'color:#b42318') : '') + facts(rows) + (sure ? p(esc(sure), 'margin-top:20px') : '') + (m.phone ? button([`Call ${m.phone}`, tel(m.phone)]) : ''), `${foot} Sent through the website of ${b.business}.`) };
}
/* ---------- sending ---------- */
let logo; // the same small file every time
async function send(env, to, reply, m) {
  logo ??= await env.ASSETS.fetch('https://a/email/logo.png').then(x => x.ok ? x.arrayBuffer() : Promise.reject(new Error('no logo')));
  const inline = (contentId, filename, type, content) => ({ disposition: 'inline', contentId, filename, type, content });
  return env.EMAIL.send({ to, from: { email: env.FROM, name: 'ClickCreateGrow' }, ...(reply ? { replyTo: reply } : {}), ...m, attachments: [inline('logo', 'clickcreategrow.png', 'image/png', logo)] });
}
const theirs = (env, r) => env.TEST === '1' ? env.OWNER_EMAIL : r.brief.email; // in test mode nobody but us gets email
export const mailReady = (env, r, until, pic) => send(env, theirs(env, r), env.FROM, readyMessage(env, r, until, !!pic));
export const mailPaid = (env, r, c) => send(env, theirs(env, r), env.OWNER_EMAIL, paidMessage(env, r, c));
export const mailLive = (env, r, url, pic, domain, again, box) => !r.paid?.cart.lines.some(l => l.key === 'web') ? Promise.reject(new Error('no website was paid for')) : send(env, theirs(env, r), env.OWNER_EMAIL, liveMessage(env, r, url, !!pic, domain, again, box));
export const mailChanged = (env, r, url, asks) => send(env, theirs(env, r), env.OWNER_EMAIL, changedMessage(env, r, url, asks));
export const mailReport = (env, r, d, test) => send(env, test ? env.OWNER_EMAIL : theirs(env, r), env.OWNER_EMAIL, reportMessage(env, r, d, test));
export const mailNew = (env, r, o, pic) => send(env, env.OWNER_EMAIL, theirs(env, r), newPreviewMessage(r, { ...o, pic: !!pic }));
export const mailSale = (env, r, c, o) => send(env, env.OWNER_EMAIL, theirs(env, r), saleMessage(env, r, c, o));
export const mailLastDay = (env, r, ends, pic, stop) => send(env, theirs(env, r), env.FROM, lastDayMessage(env, r, ends, !!pic, stop));
// ok: false = nobody said yes to this site yet, so it comes to us and not to the customer.
export const mailVisitor = (env, r, m, at, to, ok) => send(env, ok && env.TEST !== '1' ? to : env.OWNER_EMAIL, m.email, visitorMessage(r, m, at, ok && env.TEST !== '1' ? '' : `Test. On the real site this goes to ${to}.`));
export const mailOwner = (env, subject, lines, links = []) => send(env, env.OWNER_EMAIL, '', { subject, text: [...lines, ...links.map(l => `${l[0]}: ${l[1]}`)].join('\n\n'), html: frame(subject, lines.filter(Boolean).map(x => p(esc(x))).join('') + links.map(button).join('')) });
