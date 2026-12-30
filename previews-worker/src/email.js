// The two kinds of email: the customer's "your preview is ready" and short notes to the business inbox.
import { esc } from './render.js';
const FROM = env => ({ email: env.FROM, name: 'ClickCreateGrow' });
const button = ([label, url]) => `<p style="margin:28px 0"><a href="${esc(url)}" style="display:inline-block;background:#2563EB;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:8px">${esc(label)}</a></p>`;
const shell = inner => `<!doctype html><html><body style="margin:0;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:36px 32px;font:17px/1.6 Arial,Helvetica,sans-serif;color:#16161a">${inner}</td></tr></table></td></tr></table></body></html>`;

// Short on purpose: who it is for, the button, how long it stays up, how to get a change.
export function readyMessage(r, until) {
  const url = `${r.origin}/?k=${r.key}`, p = [`Hi ${r.brief.name.split(' ')[0]},`, `Here is the home page we made for ${r.brief.business}.`], after = [`It stays up until ${until}. If you want something changed, just reply and tell us.`, 'ClickCreateGrow'];
  return { subject: `Your website preview for ${r.brief.business}`, text: [...p, url, ...after].join('\n\n'), html: shell(p.map(x => `<p>${esc(x)}</p>`).join('') + button(['See my website', url]) + after.map(x => `<p>${esc(x)}</p>`).join('')) };
}
export const mailReady = (env, r, until) => env.EMAIL.send({ to: env.TEST === '1' ? env.OWNER_EMAIL : r.brief.email, from: FROM(env), replyTo: env.FROM, ...readyMessage(r, until) });
export const mailOwner = (env, subject, lines, links = []) => env.EMAIL.send({ to: env.OWNER_EMAIL, from: FROM(env), subject,
  text: [...lines, ...links.map(l => `${l[0]}: ${l[1]}`)].join('\n\n'), html: shell(lines.map(x => `<p>${esc(x)}</p>`).join('') + links.map(button).join('')) });
