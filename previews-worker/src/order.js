// Our private page for one order, opened from the "New sale" email. It always shows the newest answers, so there is only ever one email per purchase.
import { esc } from './render.js';
import { dollars } from './prices.js';
import { MARK, OWNER_CSS } from './pages.js';
import { sitePages } from './trades.js';
import { setupRows, doneBy } from './setup.js';

const when = at => new Date(at).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
const CSS = `body{margin:0;background:#fff}#ccg-owner main{width:min(100% - 40px,760px);margin:auto;padding:32px 0 80px}#ccg-owner main>svg{width:52px;height:auto;display:block}#ccg-owner h1{font:800 clamp(30px,5vw,42px)/1.1 var(--f);letter-spacing:-.02em;margin:22px 0 0}#ccg-owner .now{margin-top:18px;padding:18px 20px;border-radius:14px;background:#f3f5f8}#ccg-owner .now b{display:block;font-size:19px}#ccg-owner h2{font-size:22px;margin:40px 0 6px}
#ccg-owner dl{margin:0}#ccg-owner dl div{display:grid;grid-template-columns:clamp(104px,28%,190px) 1fr;gap:16px;padding:11px 0;border-bottom:1px solid #e6e9ee}dt{color:#5c6470}dd{margin:0;font-weight:600;white-space:pre-line;overflow-wrap:anywhere}#ccg-owner a{color:#1d4fd7}.pics{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:14px;margin-top:14px!important}.pics a{display:block;font-size:15px;overflow-wrap:anywhere}.pics :is(img,i){display:grid;place-items:center;width:100%;aspect-ratio:4/3;object-fit:cover;background:#e6e9ee;border-radius:10px;margin-bottom:6px;font-style:normal}.go{display:flex;flex-wrap:wrap;gap:12px 28px;margin-top:36px!important;font-weight:600}`;
const list = rows => `<dl>${rows.filter(x => x[1]).map(([a, b, url]) => `<div><dt>${esc(a)}</dt><dd>${url ? `<a href="${esc(url)}">${esc(b)}</a>` : esc(b)}</dd></div>`).join('')}</dl>`;

const STATE = { done: 'Done', partly: 'Partly done', cannot: 'Not done', unsure: 'Ask them' }, TONE = { done: '#15803d', partly: '#b45309', cannot: '#b42318', unsure: '#b45309' };
// What the AI did with the changes they asked for. Green only when the change landed and the second check saw it.
function builtPart(base, r, canSend) {
  const f = r.full, go = (what, label) => `<form method="post" action="${base}/order?a=${r.admin}&do=${what}" style="display:inline"><button>${label}</button></form>`; if (!f) return '';
  if (f.status === 'building') return '<h2>Their full site</h2><p>It is being built now. This takes a few minutes, then this page shows the link and what was done with each change.</p>';
  if (f.status !== 'ready') return `<h2>Their full site</h2><p><b>Not built.</b> ${esc(f.why)}</p><p class="go">${go('build', 'Try again')}</p>`;
  const left = f.requests.filter(q => q.state !== 'done').length + f.missing.length + f.broken.length + (f.order.left || []).length;
  return `<h2>Their full site</h2><p>${left ? `<b>Built. ${left} ${left > 1 ? 'things need' : 'thing needs'} a person${f.sent ? `.</b> They got the ready email ${when(f.sent)}, and it lists what is still open.` : '</b> before they hear it is ready.'}` : f.sent ? `<b>Built and sent to them</b> ${when(f.sent)}.` : '<b>Built.</b> Every change they asked for is in.'}</p><p class="go"><a href="${base}/site/?a=${r.admin}">Open their full site</a></p>
${f.requests.length ? `<h2>The changes they asked for</h2><dl class="did">${f.requests.map(q => `<div><dt style="color:${TONE[q.state]};font-weight:700">${STATE[q.state]}</dt><dd>${esc(q.asked)}${q.note ? `<small style="display:block;font-weight:400;color:#4b5058">${esc(q.note)}</small>` : ''}</dd></div>`).join('')}</dl>` : '<p>They did not ask for any changes.</p>'}
${f.order.left?.length ? `<h2>A page waits for them</h2><ul>${f.order.left.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${[...f.missing, ...f.broken].length ? `<h2>Check by hand</h2><ul>${[...f.missing, ...f.broken].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${f.open.filter(x => !f.order.left?.includes(x)).length ? `<h2>Still missing from them</h2><ul>${f.open.filter(x => !f.order.left?.includes(x)).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<p class="go">${f.sent || !canSend ? '' : go('send', 'Tell them it is ready')}${go('build', 'Build it again')}</p>`;
}
export function orderPage({ base, r, cart: c, stripe, setup, canSend }) {
  const b = r.brief, files = setup.files || [], due = doneBy(r), phone = setup.v?.phone || b.phone, tel = String(phone || '').replace(/[^\d+]/g, '');
  const now = r.paid?.test ? ['Test order. No money was paid.', setup.sent ? `They finished the form ${when(setup.sent)}.` : 'Waiting for their form.'] : !r.paid ? ['Not paid yet', 'A bank payment is on its way. Do not start building.'] : r.paid.odd ? ['Check the payment first', r.paid.odd] : setup.sent ? [`Finished the form ${when(setup.sent)}`, due ? `Their site is due by ${when(due)}.` : 'Ready to start.'] : ['Still filling in their form', 'The 72 hours start when they finish it. Whatever they typed so far is below.'];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Order: ${esc(b.business)}</title><style>${OWNER_CSS.replace('ASSETS', base)}${CSS}</style></head><body><div id="ccg-owner"><main>${MARK}<h1>${esc(b.business)}</h1><div class="now"><b>${esc(now[0])}</b><p>${esc(now[1])}</p></div>
${builtPart(base, r, canSend)}<h2>Who it is</h2>${list([['Name', b.name], ['Email', b.email, `mailto:${b.email}`], ['Phone', phone, `tel:${tel}`], ['What they do', b.trade], ['City', b.city]])}
<h2>What they bought</h2>${list([...c.lines.map(l => [l.qty > 1 ? `${l.name}s x ${l.qty}` : l.name.replace(/^Your w/, 'W'), `${dollars(l.total)} ${l.every ? 'every month' : 'one time'}`]), ['Paid', r.paid ? `${dollars(r.paid.today)} on ${when(r.paid.at)}` : ''], ['Then every month', c.monthly ? dollars(c.monthly) : ''], ['Pages', sitePages(b, r.spec, r.edit?.tabs).map(x => x.name).join(', ')]])}
${setupRows(b, c, setup).map(([t, rows]) => `<h2>${esc(t)}</h2>${list(rows)}`).join('')}
${files.length ? `<h2>Files they sent</h2><ul class="pics">${files.map(f => { const url = `${base}/media/up-${f.id}?a=${r.admin}`; return `<li><a href="${esc(url)}" target="_blank">${/^image\//.test(f.type) ? `<img src="${esc(url)}&w=480" alt="">` : '<i>Video</i>'}${esc(f.name)}</a></li>`; }).join('')}</ul>` : ''}
<p class="go"><a href="${base}/?k=${r.key}">See their preview</a>${stripe ? `<a href="${esc(stripe)}">See the payment in Stripe</a>` : ''}</p></main></div></body></html>`;
}
