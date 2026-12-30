// Every email we send, all in one frame: our logo on top, one card, one main button. No person's name in the sender or the sign-off.
// Customers get: their preview, one email per purchase, their finished site. The business inbox gets: new preview, new sale, and short notes.
import { esc } from './render.js';
import { dollars, needs, usd } from './prices.js';
import { sitePages } from './trades.js';

const INK = '#16161a', GREY = '#5c6470', LINE = '#e3e6ea', BLUE = '#2563EB', FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif", HOME = 'https://clickcreategrow.com';
const p = (html, css = '') => `<p style="margin:0 0 16px;${css}">${html}</p>`, h2 = t => `<h2 style="margin:32px 0 10px;font:700 19px/1.3 ${FONT};color:${INK}">${esc(t)}</h2>`;
const button = ([label, url]) => `<table role="presentation" cellpadding="0" cellspacing="0" class="btn" style="margin:24px 0"><tr><td align="center" bgcolor="${BLUE}" style="border-radius:8px"><a href="${esc(url)}" style="display:block;padding:15px 30px;font:700 17px/1.2 ${FONT};color:#ffffff;text-decoration:none">${esc(label)}</a></td></tr></table>`;
const quiet = ([label, url]) => p(`<a href="${esc(url)}" style="color:${BLUE}">${esc(label)}</a>`);
// The picture of their home page. It travels inside the email, so nothing private has to be open to the internet.
const picture = (r, url, on) => on ? `<a href="${esc(url)}" style="display:block;margin:24px 0 0"><img src="cid:site" width="536" alt="The home page of ${esc(r.brief.business)}" style="display:block;width:100%;height:auto;border:1px solid ${LINE};border-radius:10px"></a>` : '';
// Label on the left, answer on the right, like a form somebody filled in. Empty answers are left out.
const facts = rows => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.filter(x => x[1]).map(([a, b, url]) => `<tr><td valign="top" width="118" style="padding:7px 14px 7px 0;font:15px/1.45 ${FONT};color:${GREY}">${esc(a)}</td><td valign="top" style="padding:7px 0;font:600 15px/1.45 ${FONT};color:${INK};word-break:break-word">${url ? `<a href="${esc(url)}" style="color:${BLUE}">${esc(b)}</a>` : esc(b)}</td></tr>`).join('')}</table>`;
const cell = `border-top:1px solid ${LINE};padding:13px 0;font:16px/1.45 ${FONT};color:${INK}`, line = (a, b, small, big) => `<tr><td valign="top" style="${cell}">${big ? `<b>${esc(a)}</b>` : esc(a)}${small ? `<br><span style="font-size:14px;color:${GREY}">${esc(small)}</span>` : ''}</td><td align="right" valign="top" style="${cell}${big ? ';font-size:20px' : ''}"><b>${esc(b)}</b></td></tr>`;
const bill = (c, next) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">${c.lines.map(l => line(named(l), dollars(l.total), l.every ? 'every month' : 'one time')).join('')}${line('Paid today', dollars(c.today), '', true)}${c.monthly ? line('Then every month', dollars(c.monthly), next ? `starting ${next}` : '') : ''}</table>`;
const named = l => l.qty > 1 ? `${l.name}s x ${l.qty}` : l.name;
const steps = list => list.map(([t, x]) => p(`<b>${esc(t)}</b><br>${esc(x)}`)).join('');
const frame = (title, inner, foot) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(title)}</title><style>@media(max-width:520px){.out{padding:0!important}.card{border-radius:0!important;border-left:0!important;border-right:0!important}.in{padding:26px 20px 14px!important}.top{padding:20px 20px 0!important}.btn,.btn td{width:100%!important}}</style></head>
<body style="margin:0;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f4f5f7"><tr><td align="center" class="out" style="padding:32px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;border:1px solid ${LINE};border-radius:14px">
<tr><td class="top" style="padding:26px 32px 0"><a href="${HOME}"><img src="cid:logo" width="196" height="24" alt="ClickCreateGrow" style="display:block;width:196px;height:auto;border:0;font:700 20px/1.2 ${FONT};color:${INK}"></a></td></tr>
<tr><td class="in" style="padding:28px 32px 18px;font:16px/1.6 ${FONT};color:${INK}"><h1 style="margin:0 0 16px;font:700 26px/1.25 ${FONT};color:${INK}">${esc(title)}</h1>${inner}</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px"><tr><td align="center" style="padding:20px 20px 28px;font:13px/1.6 ${FONT};color:${GREY}">${foot ? esc(foot) + '<br>' : ''}<a href="${HOME}" style="color:${GREY}">ClickCreateGrow</a></td></tr></table></td></tr></table></body></html>`;
const plain = l => l.filter(Boolean).join('\n\n'), first = b => (b.name || '').trim().split(/\s+/)[0], city = b => (b.city || '').split(',')[0];
const talk = env => env.BOOK_URL ? ['Book 15 minutes with Jordan', env.BOOK_URL] : null; // shows up once there is a real booking link
const day = at => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' });
// The same date next month, or that month's last day, which is also how Stripe bills.
export const nextBill = at => { const d = new Date(at), n = new Date(at); n.setUTCDate(1); n.setUTCMonth(d.getUTCMonth() + 1); n.setUTCDate(Math.min(d.getUTCDate(), new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).getUTCDate())); return day(n); };

export function readyMessage(env, r, until, pic) {
  const b = r.brief, url = `${r.origin}/?k=${r.key}`, book = talk(env), rest = sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).filter(n => n !== 'Home').join(', ');
  const hi = `Hi ${first(b)}, here is the home page we made for ${b.business}. Open it on your phone and tap around.`, stay = `It is private, and it stays up until ${until}.`, like = `Press “Get this website” at the top of the page. It is ${dollars(usd('web'))} a month, with no setup fee and no contract.${rest ? ` Then we build your other pages: ${rest}.` : ''}`, change = 'Just reply to this email and tell us.';
  return { subject: `Your website preview for ${b.business}`, text: plain([hi, url, stay, `Like it? ${like}`, `Want something changed? ${change}`, book && `${book[0]}: ${book[1]}`, 'ClickCreateGrow']),
    html: frame('Your website preview is ready', p(esc(hi)) + picture(r, url, pic) + button(['See my website', url]) + (book ? quiet(book) : '') + p(esc(stay)) + h2('Like it?') + p(esc(like)) + h2('Want something changed?') + p(esc(change))) };
}

// What happens next, one part for each thing they bought, so any mix reads right. `us` is the same thing seen from our side.
const NEXT = {
  web: { them: b => ['Your website', `Reply with ${b.send}, and anything you want different. If you already have a web address, tell us which one. If not, tell us the one you would like. You see your pages before anything goes online.`], us: 'Website: get their photos, hours and web address, build the pages, show them, then put it online.' },
  logo: { them: () => ['Your logo', 'Tell us the colors you like and anything you want in it. A picture of a logo you like helps.'], us: 'Logo: get their colors and ideas, then design it.' },
  mct: { them: () => ['Missed-call text back', 'Reply with the phone number your customers call, and what you want the text to say.'], us: 'Text back: get their business number and the words, then set it up.' },
  lead: { them: () => ['Lead finder', 'Tell us who your best customers are and which area you want to reach.'], us: 'Lead finder: get their ideal customer and area, then set it up.' },
  cards: { them: () => ['Business cards', 'Reply with the name, phone number and anything else you want on them, and the address to ship them to. You see the design before we print.'], us: 'Business cards: get the details and shipping address, show them the design, then order.' },
  merch: { them: () => ['Merch', 'Reply with your sizes and the address to ship to. You see the design before we print.'], us: 'Merch: get sizes and shipping address, show them the design, then order.' },
};
const parts = c => [...new Set(c.lines.map(l => l.key.replace(/\d+$/, '')))].map(k => NEXT[k]).filter(Boolean); // an extra page is part of the website
export function paidMessage(env, r, c, at = Date.now()) {
  const b = r.brief, name = first(b), send = needs(b, c)[0], web = c.lines.some(l => l.key === 'web'), book = talk(env), next = nextBill(at);
  const hi = `Thank you${name ? `, ${name}` : ''}. Your payment went through${web ? `, and we are getting started on the full site for ${b.business}` : ' and we are getting started'}.`, pages = web ? `Your pages: ${sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).join(', ')}.` : '';
  const todo = parts(c).map(x => x.them({ send })), end = c.monthly ? 'Want to change something or cancel? Just reply. There is no contract.' : 'Want to change something? Just reply.';
  return { subject: `You are all set${name ? `, ${name}` : ''}. Here is what happens next`,
    text: plain([hi, ['What you got', ...c.lines.map(l => `${named(l)}: ${dollars(l.total)} ${l.every ? 'every month' : 'one time'}`), `Paid today: ${dollars(c.today)}`, ...(c.monthly ? [`Then every month: ${dollars(c.monthly)}, starting ${next}`] : [])].join('\n'), pages, 'What happens next', ...todo.map(x => x.join('\n')), book && `${book[0]}: ${book[1]}`, end, 'ClickCreateGrow']),
    html: frame('You are all set', p(esc(hi)) + h2('What you got') + bill(c, next) + (pages ? p(esc(pages), 'margin-top:16px') : '') + h2('What happens next') + p('Just reply to this email with what we need.') + steps(todo) + (book ? quiet(book) : '') + p(esc(end), `color:${GREY}`)) };
}
export function liveMessage(env, r, url, pic) {
  const b = r.brief, name = first(b), hi = `Hi ${name}, the website for ${b.business} is online and anyone can visit it.`, tips = [['Tell people', 'Put the address on your Google profile, your social pages and your cards.'], ['Need a change?', 'New hours, a new photo, a different price? Reply to this email and we take care of it.']];
  return { subject: `Your website is live, ${name}`, text: plain([hi, url, ...tips.map(x => x.join('\n')), 'ClickCreateGrow']), html: frame('Your website is live', p(esc(hi)) + picture(r, url, pic) + button(['Visit my website', url]) + p(`<a href="${esc(url)}" style="color:${BLUE}">${esc(url.replace(/^https?:\/\/|\/$/g, ''))}</a>`) + steps(tips)) };
}

/* ---------- to the business inbox ---------- */
const reach = b => [['Name', b.name], ['Email', b.email, `mailto:${b.email}`], ['Phone', b.phone, `tel:${String(b.phone || '').replace(/[^\d+]/g, '')}`]];
export function newPreviewMessage(r, { until, title, why, go, pic }) {
  const b = r.brief, f = r.form || {}, head = `${title || 'New preview'}: ${b.business}${city(b) ? ` (${city(b)})` : ''}`, colors = f.colors?.text || '';
  const rows = [['Business', b.business], ['What they do', b.trade], ['City', b.city], ...reach(b), ['Logo', b.logoKey ? 'sent with the form' : 'none'], ['Photos', b.media?.length ? `${b.media.length} sent` : ''], ['Colors', colors], ['About them', f.about], ['Their website', b.link], ['Also wants', (f.addons || []).map(x => `${x.title} (${x.price})`).join(', ')], ['Preview until', until]];
  return { subject: head, text: plain([why, rows.filter(x => x[1]).map(x => `${x[0]}: ${x[1]}`).join('\n'), `${go[0]}: ${go[1]}`, 'Reply to this email to reach them.']), html: frame(head, (why ? p(esc(why)) : '') + facts(rows) + picture(r, go[1], pic) + button(go), 'Reply to this email to reach them.') };
}
export function saleMessage(env, r, c, { odd, at = Date.now(), subscription } = {}) {
  const b = r.brief, head = `${odd ? 'Check this order' : 'New sale'}: ${b.business}, ${dollars(c.today)}`, web = c.lines.some(l => l.key === 'web'), todo = parts(c).map(x => x.us), url = r.origin && `${r.origin}/?k=${r.key}`, stripe = subscription && `https://dashboard.stripe.com/${env.TEST === '1' ? 'test/' : ''}subscriptions/${subscription}`;
  const warn = odd ? `The payment and the order do not match. ${odd} Look at it in Stripe before building.` : '', rows = [['Business', b.business], ...reach(b), ['Pages', web ? sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).join(', ') : '']];
  return { subject: head, text: plain([warn, rows.filter(x => x[1]).map(x => `${x[0]}: ${x[1]}`).join('\n'), [...c.lines.map(l => `${named(l)}: ${dollars(l.total)} ${l.every ? 'a month' : 'one time'}`), `Paid today: ${dollars(c.today)}`, ...(c.monthly ? [`Then every month: ${dollars(c.monthly)}, starting ${nextBill(at)}`] : [])].join('\n'), ['What we do next', ...todo].join('\n'), url && `Their preview: ${url}`, stripe && `In Stripe: ${stripe}`]),
    html: frame(head, (warn ? p(`<b>${esc(warn)}</b>`, 'color:#b42318') : '') + facts(rows) + h2('What they bought') + bill(c, nextBill(at)) + h2('What we do next') + todo.map(x => p(esc(x).replace(/^[^:]+:/, '<b>$&</b>'), 'margin-bottom:10px')).join('') + (url ? button(['Open their preview', url]) : '') + (stripe ? quiet(['See the payment in Stripe', stripe]) : ''), 'Reply to this email to reach them.') };
}

/* ---------- sending ---------- */
let logo; // the same small file every time
async function send(env, to, reply, m, pic) {
  logo ??= await env.ASSETS.fetch('https://a/email/logo.png').then(x => x.ok ? x.arrayBuffer() : Promise.reject(new Error('no logo')));
  const inline = (contentId, filename, type, content) => ({ disposition: 'inline', contentId, filename, type, content });
  return env.EMAIL.send({ to, from: { email: env.FROM, name: 'ClickCreateGrow' }, ...(reply ? { replyTo: reply } : {}), ...m, attachments: [inline('logo', 'clickcreategrow.png', 'image/png', logo), ...(pic ? [inline('site', 'website.jpg', 'image/jpeg', pic)] : [])] });
}
const theirs = (env, r) => env.TEST === '1' ? env.OWNER_EMAIL : r.brief.email; // in test mode nobody but us gets email
export const mailReady = (env, r, until, pic) => send(env, theirs(env, r), env.FROM, readyMessage(env, r, until, !!pic), pic);
export const mailPaid = (env, r, c, at) => send(env, theirs(env, r), env.OWNER_EMAIL, paidMessage(env, r, c, at));
export const mailLive = (env, r, url, pic) => send(env, theirs(env, r), env.OWNER_EMAIL, liveMessage(env, r, url, !!pic), pic);
export const mailNew = (env, r, o, pic) => send(env, env.OWNER_EMAIL, theirs(env, r), newPreviewMessage(r, { ...o, pic: !!pic }), pic);
export const mailSale = (env, r, c, o) => send(env, env.OWNER_EMAIL, theirs(env, r), saleMessage(env, r, c, o));
export const mailOwner = (env, subject, lines, links = []) => send(env, env.OWNER_EMAIL, '', { subject, text: [...lines, ...links.map(l => `${l[0]}: ${l[1]}`)].join('\n\n'), html: frame(subject, lines.filter(Boolean).map(x => p(esc(x))).join('') + links.map(button).join('')) });
