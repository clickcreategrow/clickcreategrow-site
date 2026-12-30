// The two kinds of email: the customer's "your preview is ready" and short notes to the business inbox.
import { esc } from './render.js';
import { dollars, needs } from './prices.js';
import { sitePages } from './trades.js';
const FROM = env => ({ email: env.FROM, name: 'ClickCreateGrow' });
const button = ([label, url]) => `<p style="margin:28px 0"><a href="${esc(url)}" style="display:inline-block;background:#2563EB;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:8px">${esc(label)}</a></p>`;
const shell = inner => `<!doctype html><html><body style="margin:0;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:36px 32px;font:17px/1.6 Arial,Helvetica,sans-serif;color:#16161a">${inner}</td></tr></table></td></tr></table></body></html>`;

// Short on purpose: who it is for, the button, how long it stays up, how to get a change.
export function readyMessage(r, until) {
  const url = `${r.origin}/?k=${r.key}`, p = [`Hi ${r.brief.name.split(' ')[0]},`, `Here is the home page we made for ${r.brief.business}.`], after = [`It stays up until ${until}. If you want something changed, just reply and tell us.`, 'ClickCreateGrow'];
  return { subject: `Your website preview for ${r.brief.business}`, text: [...p, url, ...after].join('\n\n'), html: shell(p.map(x => `<p>${esc(x)}</p>`).join('') + button(['See my website', url]) + after.map(x => `<p>${esc(x)}</p>`).join('')) };
}
// Right after paying: thanks, what they bought, what we need from them. No finish date, because we never promise one.
const S = 'border-top:1px solid #e3e6ea;padding:12px 0;font:16px/1.5 Arial,Helvetica,sans-serif;color:#16161a', row = (a, b, small = '', strong = false) => `<tr><td style="${S}">${strong ? `<b>${esc(a)}</b>` : esc(a)}${small ? `<br><span style="color:#5c6470;font-size:14px">${esc(small)}</span>` : ''}</td><td align="right" valign="top" style="${S}"><b>${esc(b)}</b></td></tr>`;
export function paidMessage(r, c) {
  const name = r.brief.name.split(' ')[0], hi = [`Hi ${name},`, `Thank you. Your payment went through and we are getting started on the full site for ${r.brief.business}.`], pages = sitePages(r.brief, r.spec, r.edit?.tabs).map(p => p.name).join(', ');
  const [send, logo] = needs(r.brief, c), todo = [`Reply to this email with ${send}, and anything you want different.`, ...(logo ? [logo] : []), 'If you already have a web address, tell us which one. If not, tell us the one you would like.', 'We build your pages and show you before anything goes online.'], end = ['Want to change something or cancel? Just reply. There is no contract.', 'ClickCreateGrow'];
  const lines = c.lines.map(l => [l.qty > 1 ? `${l.name}s x ${l.qty}` : l.name, dollars(l.total), l.every ? 'every month' : 'one time']);
  return { subject: `You are all set, ${name}. Here is what happens next`,
    text: [...hi, ['What you got', ...lines.map(l => `${l[0]}: ${l[1]} ${l[2]}`), `Paid today: ${dollars(c.today)}`, `Then every month: ${dollars(c.monthly)}`].join('\n'), `Your pages: ${pages}.`, ['What happens next', ...todo.map((x, i) => `${i + 1}. ${x}`)].join('\n'), ...end].join('\n\n'),
    html: shell(`${hi.map(x => `<p>${esc(x)}</p>`).join('')}<p style="margin:28px 0 8px;font-size:19px"><b>What you got</b></p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lines.map(l => row(...l)).join('')}${row('Paid today', dollars(c.today), '', true)}${row('Then every month', dollars(c.monthly))}</table><p>Your pages: ${esc(pages)}.</p><p style="margin:28px 0 8px;font-size:19px"><b>What happens next</b></p><ol style="margin:0;padding-left:22px">${todo.map(x => `<li style="margin:0 0 10px">${esc(x)}</li>`).join('')}</ol>${end.map(x => `<p>${esc(x)}</p>`).join('')}`) };
}
export const mailPaid = (env, r, c) => env.EMAIL.send({ to: env.TEST === '1' ? env.OWNER_EMAIL : r.brief.email, from: FROM(env), replyTo: env.OWNER_EMAIL, ...paidMessage(r, c) });
export const mailReady = (env, r, until) => env.EMAIL.send({ to: env.TEST === '1' ? env.OWNER_EMAIL : r.brief.email, from: FROM(env), replyTo: env.FROM, ...readyMessage(r, until) });
export const mailOwner = (env, subject, lines, links = []) => env.EMAIL.send({ to: env.OWNER_EMAIL, from: FROM(env), subject,
  text: [...lines, ...links.map(l => `${l[0]}: ${l[1]}`)].join('\n\n'), html: shell(lines.map(x => `<p>${esc(x)}</p>`).join('') + links.map(button).join('')) });
