// The two kinds of email: the customer's "your preview is ready" and short notes to the business inbox.
import { esc } from './render.js';
const FROM = env => ({ email: env.FROM, name: 'ClickCreateGrow' });
const button = ([label, url]) => `<p style="margin:28px 0"><a href="${esc(url)}" style="display:inline-block;background:#2563EB;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:8px">${esc(label)}</a></p>`;
const shell = inner => `<!doctype html><html><body style="margin:0;background:#f4f5f7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:12px" cellpadding="0" cellspacing="0"><tr><td style="padding:36px 32px;font:17px/1.6 Arial,Helvetica,sans-serif;color:#16161a">${inner}</td></tr></table></td></tr></table></body></html>`;

export function readyMessage(r) {
  const first = r.brief.name.split(' ')[0], url = `${r.origin}/?k=${r.key}`, biz = r.brief.business;
  const p = [`Hi ${first},`, `The home page we made for ${biz} is ready. Open it on your phone or computer and see how it looks.`];
  const after = [`This free preview is your home page. When you sign up, we build the rest of your pages too.`, `We guessed your list of services${r.brief.logoKey ? '' : ' and drew a simple logo'}. If something is not right, press "Change something" on the page and tell us in your own words.`, `If you like it, press "I want this one" on the page or reply to this email. It is $200 a month and you can cancel anytime. If not, you owe nothing, and the preview goes away on its own after 14 days.`, 'ClickCreateGrow'];
  return { subject: `Your website preview for ${biz}`, text: [...p, url, ...after, `You got this email because you asked for a preview at clickcreategrow.com.`].join('\n\n'),
    html: shell(p.map(x => `<p>${esc(x)}</p>`).join('') + button(['See your website', url]) + after.map(x => `<p>${esc(x)}</p>`).join('') + '<p style="font-size:14px;color:#5c6470">You got this email because you asked for a preview at clickcreategrow.com.</p>') };
}
export const mailReady = (env, r) => env.EMAIL.send({ to: env.TEST === '1' ? env.OWNER_EMAIL : r.brief.email, from: FROM(env), replyTo: env.FROM, ...readyMessage(r) });
export const mailOwner = (env, subject, lines, links = []) => env.EMAIL.send({ to: env.OWNER_EMAIL, from: FROM(env), subject,
  text: [...lines, ...links.map(l => `${l[0]}: ${l[1]}`)].join('\n\n'), html: shell(lines.map(x => `<p>${esc(x)}</p>`).join('') + links.map(button).join('')) });
