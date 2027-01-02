// The short form right after paying. It asks only about what they bought, never asks twice for something they already told us (the preview form, the
// change box, the checkout), saves by itself and can be finished
// any time from the email. Nothing in it is required, so nobody is ever stuck, and nobody has to email us their details.
import { esc } from './render.js';
import { dollars } from './prices.js';
import { pageKind } from './trades.js';
import { foundSocial, socials } from './social.js';

const kinds = c => new Set((c?.lines || []).map(l => l.key.replace(/\d+$/, '')));
const line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n), text = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').trim().slice(0, n);

// A site they already have, unless the link is only a social or maps page.
const site = b => { try { const h = new URL(/^https?:/.test(b.link) ? b.link : 'https://' + b.link).hostname.replace(/^www\./, ''); return b.link && /\./.test(h) && !/(facebook|instagram|tiktok|yelp|linktr|google|goo\.gl|youtube|linkedin)/.test(h) ? h : ''; } catch { return ''; } };
// Every question, in the order it is asked. `for`: what they bought (the first one they have shows it, so a phone number is asked once).
// `start(brief, setup)`: what we already know. `skip`: not asked at all. `us`: its name on our own order page.
const Q = [
  { for: ['web'], key: 'address_kind', us: 'Web address', pick: [['new', 'I need one'], ['have', 'I already have one']], start: b => site(b) ? 'have' : 'new', label: 'Your web address' },
  { for: ['web'], key: 'domain', us: 'Address they want', start: site, label: 'Which one?', hint: 'Like yourbusiness.com. If you need one, we get it for you, in your name. If that one is taken, we show you what is free.', place: 'yourbusiness.com', n: 120, type: 'url' },
  { for: ['web', 'mct', 'cards'], key: 'phone', us: 'Business phone', label: 'The phone number your customers call', start: (b, s) => s?.asked?.match(/\(?\d{3}\)?[-. ]{0,2}\d{3}[-. ]?\d{4}(?!\d)/g)?.at(-1) || b.phone, n: 30, type: 'tel' },
  { for: ['web'], key: 'address', us: 'Street address', label: 'Street address', hint: 'Leave it empty if you go to your customers.', n: 160, auto: 'street-address' },
  { for: ['web'], key: 'hours', us: 'Hours', label: 'Hours', place: 'Mon to Fri 9 to 6\nSat 10 to 2', n: 400, rows: 3 },
  // The names on the preview are our guess, so the list starts from them and the owner fixes it.
  { for: ['web'], key: 'list', us: 'Services or menu', label: b => b.menu ? 'Your menu' : 'What you offer', hint: b => `This is what your preview shows. Fix anything that is wrong, and add prices if you want them on your site.${b.menu ? ' You can also send a photo of your menu below.' : ''}`, start: (b, s) => s?.list, n: 4000, rows: 6 },
  { for: ['web'], key: 'mail_to', us: 'Messages go to', label: 'Where should messages from your website go?', hint: 'When someone fills in a form on your site, we send it to this email.', start: b => b.email, n: 160, type: 'email' },
  { for: ['web'], key: 'photos', files: 'photo', us: 'Photos', label: b => b.media.length ? 'More photos or videos' : 'Photos or videos', hint: (b, s) => { const g = s?.pages?.find(p => pageKind(p) === 'gallery'); return g && b.media.length < 3 ? `Your "${g}" page shows your own photos, so it needs at least 3. Until you send them, we put an About page in its place. The rest of your site keeps the photos in your preview.` : b.media.length ? 'We have the ones you already sent. Add more only if you want.' : 'Your work, your place, your team. If you skip this, we keep the ones in your preview.'; }, many: true },
  { for: ['web'], key: 'logofile', files: 'logo', us: 'Logo', label: 'Your logo', hint: 'If you skip this, we keep the one in your preview.', skip: (b, k) => b.logoKey || k.has('logo') },
  { for: ['web'], key: 'google', us: 'On Google', pick: [['yes', 'Yes'], ['no', 'Not yet, help me']], label: 'Is your business on Google?', skip: b => b.placeId },
  { for: ['web'], key: 'social_ig', us: 'Instagram', head: 'Your social pages', headHint: 'They become small icons at the bottom of your site. Leave out the ones you do not have. We never need a password.', label: 'Instagram', start: (b, s) => foundSocial('instagram', s?.asked, b.link, b.about), place: '@yourbusiness or a link', n: 300, type: 'url' },
  { for: ['web'], key: 'social_fb', us: 'Facebook', tight: true, label: 'Facebook', start: (b, s) => foundSocial('facebook', s?.asked, b.link, b.about), place: 'The link to your page', n: 300, type: 'url' },
  { for: ['web'], key: 'social_more', us: 'Other pages', tight: true, label: 'Any other page', start: (b, s) => ['tiktok', 'youtube', 'yelp', 'x', 'nextdoor', 'linkedin'].map(k => foundSocial(k, s?.asked, b.link, b.about)).filter(Boolean).join('\n'), place: 'TikTok, YouTube, Yelp. One link per line', n: 900, rows: 2 },
  { for: ['web'], key: 'story', us: 'How it started', label: (b, s) => s?.needs?.find(q => q.instead === 'story')?.q || 'How did your business start?', hint: (b, s) => s?.needs?.find(q => q.instead === 'story')?.about ? `You asked for this: "${s.needs.find(q => q.instead === 'story').about}"` : 'A sentence or two is enough. We tell it on your site. If you skip this, we leave it out.', start: b => STORY.test(b.about) ? b.about : '', place: 'Example: I learned to bake from my mom and opened this shop in 2014', n: 1500, rows: 3 },
  { for: ['web'], key: 'notes', us: 'Wants changed', label: 'Anything you want different?', start: (b, s) => s?.asked, hint: (b, s) => s?.asked ? 'This is what you told us on your preview. Add to it if you want.' : '', place: 'Example: take out catering and add our lunch special', n: 6000, rows: 4 },
  { for: ['logo'], key: 'logo_colors', us: 'Colors', label: 'Colors you like', start: b => b.colorText, place: 'Example: dark green and gold', n: 200 },
  { for: ['logo'], key: 'logo_idea', us: 'Idea', label: 'Anything you want in it?', place: 'Example: a palm tree, or just our name', n: 600, rows: 3 },
  { for: ['logo'], key: 'logopics', files: 'idea', us: 'Logos they like', label: 'Logos you like', hint: 'A picture of any logo whose style you like.', many: true },
  { for: ['mct'], key: 'mct_text', us: 'The text', label: 'The text people get when you miss their call', start: b => `Hi, this is ${b.business}. Sorry we missed your call. How can we help?`, n: 300, rows: 3 },
  { for: ['lead'], key: 'lead_who', us: 'Best customers', label: 'Who are your best customers?', place: 'Example: offices with 20 or more people', n: 600, rows: 3 },
  { for: ['lead'], key: 'lead_where', us: 'Area', label: 'Where should we look?', start: b => b.city, n: 200 },
  { for: ['cards'], key: 'card_lines', us: 'On the card', label: 'What goes on your cards', hint: 'We add your business name, logo, phone number and web address.', start: b => [b.name, b.email].filter(Boolean).join('\n'), n: 400, rows: 3 },
  { for: ['cards'], key: 'card_ship', us: 'Ship to', label: 'Where do we ship them?', hint: (b, s, k) => k.has('web') ? 'Leave it empty if it is the street address above.' : '', place: 'Street, city, state and ZIP', n: 240, rows: 2, auto: 'shipping street-address' },
];
// Told us already, in what they wrote about their business on the first form.
const STORY = /\b(started|opened|founded|began|since (19|20)\d\d|passed down|my (grand)?(mother|father|mom|dad|parents|abuela|abuelo))\b/i;
// What a change they asked for still needs from them (see needs in index.js), asked on this same form.
const needQ = (s, k) => k.has('web') ? (s?.needs || []).filter(q => q.instead !== 'story').map(q => ({ for: ['web'], key: q.key, us: q.q, label: q.q, hint: q.about ? `You asked for this: "${q.about}"` : '', n: 1500, rows: 3, need: true })) : [];
const PARTS = { web: ['Your website', 'We already have your home page. This is for the rest.'], logo: ['Your logo', 'You see it before we use it.'], mct: ['Missed-call text back', 'We wrote the text for you. Change it if you want.'], lead: ['Lead finder', 'So we look for the right people.'], cards: ['Your business cards', 'You see the design before we print.'] };

const asked = (b, c, s) => { const k = kinds(c), say = x => typeof x === 'function' ? x(b, s, k) : x; const list = needQ(s, k), at = s?.sent ? 0 : Q.findIndex(q => q.key === 'story') + 1; return [...Q.slice(0, at), ...list, ...Q.slice(at)].filter(q => q.for.some(x => k.has(x)) && !q.skip?.(b, k)).map(q => ({ ...q, for: q.for.find(x => k.has(x)), label: say(q.label), hint: say(q.hint) })); };
export const answers = (b, c, setup) => Object.fromEntries(asked(b, c, setup).filter(q => !q.files).map(q => [q.key, setup?.v?.[q.key] ?? q.start?.(b, setup) ?? '']));
// Only the questions they were asked, cut to size. Anything else a browser sends is dropped.
export const cleanAnswers = (b, c, d, s) => Object.fromEntries(asked(b, c, s).filter(q => !q.files && typeof d?.[q.key] === 'string').map(q => [q.key, q.pick ? (q.pick.some(x => x[0] === d[q.key]) ? d[q.key] : q.pick[0][0]) : q.rows ? text(d[q.key], q.n) : line(d[q.key], q.n)]));
// 72 hours, counted from the later of the two: the money arrived, or they finished the form. Only websites have a promise.
export const HOURS = 72;
export const doneBy = r => r.paid && r.setup?.sent && r.paid.cart.lines.some(l => l.key === 'web') ? Math.max(r.paid.at, r.setup.sent) + HOURS * 3600_000 : 0;
export const FILE_KINDS = { photo: 24, logo: 1, idea: 6 };
export const canUpload = (b, c, kind) => asked(b, c).some(q => q.files === kind);
// The answers, grouped by what they bought, for our own page.
export function setupRows(b, c, setup) {
  const v = answers(b, c, setup), files = setup?.files || [];
  return Object.keys(PARTS).filter(k => kinds(c).has(k)).map(k => [PARTS[k][0].replace('Your w', 'W').replace('Your l', 'L').replace('Your b', 'B'), asked(b, c, setup).filter(q => q.for === k).map(q => {
    if (!q.files) return [q.us, q.pick ? q.key === 'google' ? ({ yes: 'yes', no: 'not yet, wants help' }[v.google] || 'not given') : v[q.key] === 'have' ? 'already has one' : 'needs a new one' : v[q.key] || (q.key === 'card_ship' && v.address ? 'same as the street address' : 'not given')];
    const n = files.filter(f => f.kind === q.files).length; return [q.us, n ? `${n} sent` : q.files === 'idea' ? 'none' : b.media.length && q.files === 'photo' ? `${b.media.length} sent with the first form` : 'keep the preview\'s'];
  })]);
}

const thumb = (base, f) => `<li data-id="${f.id}">${/^image\//.test(f.type) ? `<img src="${base}/media/up-${f.id}?w=240" alt="">` : '<i>Video</i>'}<span>${esc(f.name)}</span><button type="button" class="lnk" data-remove>Remove</button></li>`;
export const fileList = (base, files, kind) => files.filter(f => f.kind === kind).map(f => thumb(base, f)).join('');
function field(q, v, base, files) {
  const id = 's_' + q.key, hint = q.hint ? `<p class="hint" id="${id}_h">${esc(q.hint)}</p>` : '', by = q.hint ? ` aria-describedby="${id}_h"` : '';
  if (q.pick) return `<fieldset><legend>${q.label}</legend><div class="two">${q.pick.map(([k, t]) => `<label><input type="radio" name="${q.key}" value="${k}"${v[q.key] === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  if (q.files) return `<div class="f" data-kind="${q.files}"><b class="lab" id="${id}_l">${q.label}</b>${hint}<ul class="files">${fileList(base, files, q.files)}</ul><label class="drop"><input type="file" accept="image/*${q.files === 'photo' ? ',video/mp4,video/quicktime' : ''}"${q.many ? ' multiple' : ''} aria-labelledby="${id}_l"${by}><span>${q.many ? 'Add files' : 'Add a file'}</span></label><p class="err" role="alert"></p></div>`;
  const common = `id="${id}" name="${q.key}" maxlength="${q.n}"${by}${q.place ? ` placeholder="${esc(q.place).replace(/\n/g, '&#10;')}"` : ''}`;
  const top = q.head ? `<h3>${q.head}</h3><p class="hint">${q.headHint}</p>` : '', out = /^social_/.test(q.key) ? `<p class="hint opens" data-opens="${q.key}">${opens(v)[q.key]}</p>` : '';
  return `${top}<div class="f${q.head || q.tight ? ' tight' : ''}"><label class="lab" for="${id}">${esc(q.label)}</label>${hint}${q.rows ? `<textarea ${common} rows="${q.rows}"${q.auto ? ` autocomplete="${q.auto}"` : ''}>${esc(v[q.key])}</textarea>` : `<input ${common} type="${q.type === 'url' ? 'text' : q.type || 'text'}"${q.type === 'url' ? ' inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false"' : q.type === 'tel' ? ' autocomplete="tel"' : q.type === 'email' ? ' autocomplete="email"' : q.auto ? ` autocomplete="${q.auto}"` : ''} value="${esc(v[q.key])}">`}${out}</div>`;
}
// Which page each icon will open, so they see a wrong one right away.
export function opens(v) {
  const one = k => { const { links, unclear } = socials({ [k]: v[k] }); return [...links.map(l => `Opens <a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(decodeURI(l.url).replace(/^https:\/\/(www\.)?|\/$/g, '').slice(0, 60))}</a>`), ...unclear.map(u => `We can't find a page from "${esc(u.typed)}". Open it, copy the link and paste it here.`)].join('<br>'); };
  return { social_ig: one('social_ig'), social_fb: one('social_fb'), social_more: one('social_more') };
}
export const SETUP_CSS = `.setup{width:min(100% - 40px,680px);margin:auto;padding:clamp(36px,6vw,72px) 0 72px}.setup .paid{margin-top:14px!important;font-weight:600}.setup .lead{font-size:19px;color:#4b5058;margin-top:12px!important}
#ccg-owner .setup section{border-top:3px solid #16161a;margin-top:44px;padding-top:18px}#ccg-owner .setup h2{font-size:28px}#ccg-owner .setup h3{font:700 18px/1.35 var(--f);margin:26px 0 0}#ccg-owner .setup .f.tight{margin-top:14px}#ccg-owner .setup .tight .lab{font-size:16px;font-weight:600}#ccg-owner .setup .tight :is(input,textarea){margin-top:6px}#ccg-owner .setup .opens{margin-top:6px;overflow-wrap:anywhere}#ccg-owner .setup .opens:empty{display:none}.opens a{color:#1d4fd7;font-weight:600}#ccg-owner .setup h2+p{color:#4b5058;margin-top:6px}#ccg-owner .setup .hint{color:#4b5058;font-size:16px;margin:2px 0 0}.setup .f,.setup fieldset{margin:26px 0 0;border:0;padding:0;min-width:0}#ccg-owner .setup .lab,.setup legend{display:block;font:700 18px/1.35 var(--f);padding:0}
#ccg-owner .setup :is(input:not([type=radio]):not([type=file]),textarea){display:block;width:100%;min-height:54px;margin:10px 0 0;font:400 17px/1.5 var(--f);color:#16161a;background:#fff;border:1.5px solid #8b919a;border-radius:12px;padding:13px 16px}#ccg-owner .setup textarea{min-height:0}.setup ::placeholder{color:#6b7280;opacity:1}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}#ccg-owner .two label{display:flex;align-items:center;gap:10px;min-height:54px;padding:10px 14px;border:1.5px solid #8b919a;border-radius:12px;cursor:pointer;font-weight:600;font-size:17px;line-height:1.25}#ccg-owner .two label:has(:checked){border-color:#2563eb;background:#f5f8ff;box-shadow:inset 0 0 0 1px #2563eb}.two input{width:22px;height:22px;margin:0;flex:none;accent-color:#2563eb}
.drop{position:relative;display:inline-flex;margin-top:12px!important}.drop input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.drop span{display:flex;align-items:center;min-height:50px;padding:0 22px;border-radius:12px;background:#e6e9ee;font-weight:700}.drop:hover span{background:#dce0e7}.drop:has(:focus-visible) span{outline:3px solid #60a5fa;outline-offset:2px}.drop.busy{opacity:.6;pointer-events:none}
.files{display:grid;gap:10px}.files:not(:empty){margin-top:12px!important}#ccg-owner .files li{display:flex;align-items:center;gap:14px}.files :is(img,i){width:72px;height:54px;object-fit:cover;border-radius:8px;background:#e6e9ee;flex:none;display:grid;place-items:center;font-style:normal;font-size:14px}.files span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ccg-owner .files button.lnk{margin-left:auto;flex:none}#ccg-owner .setup .err{margin:10px 0 0}
.send{margin-top:44px;display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px}.send p{color:#4b5058}@media(max-width:599px){#ccg-owner .send button{width:100%;min-height:56px;font-size:18px}}.got{border:1.5px solid #dfe2e6;border-radius:16px;padding:22px;margin-top:28px}.got:focus{outline:0}#ccg-owner .got h2{font-size:24px}#ccg-owner .got p{margin-top:6px;color:#4b5058}`;

const JS = `(function(){var B=BASE,F=document.getElementById('setup'),say=F.querySelector('[data-state]'),t,dirty=false;
function data(){var d={};new FormData(F).forEach(function(v,k){if(typeof v==='string')d[k]=v});return d}
function post(p,d,keep){return fetch(B+p,{method:'POST',keepalive:!!keep,headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw j;return j})})}
function save(keep){clearTimeout(t);if(!dirty)return;dirty=false;post('/setup',data(),keep).then(function(j){for(var k in j.opens||{}){var o=F.querySelector('[data-opens='+k+']');if(o)o.innerHTML=j.opens[k]}say.textContent='Saved. You can come back any time.'}).catch(function(){dirty=true;say.textContent='That did not save. Check your connection.'})}
F.addEventListener('input',function(e){if(e.target.type==='file')return;dirty=true;clearTimeout(t);t=setTimeout(save,900)});addEventListener('pagehide',function(){save(true)});
F.addEventListener('change',function(e){if(e.target.type!=='file')return;var x=e.target,box=x.closest('[data-kind]'),err=box.querySelector('.err'),drop=box.querySelector('.drop'),label=drop.querySelector('span'),was=label.textContent,list=[].slice.call(x.files),n=0;err.textContent='';drop.classList.add('busy');
(function next(){var f=list[n++];if(!f){drop.classList.remove('busy');label.textContent=was;x.value='';return}label.textContent='Sending '+n+' of '+list.length;if(f.size>95e6){err.textContent=f.name+' is too big. The limit is 95 MB.';return next()}
fetch(B+'/setup/file?kind='+box.dataset.kind+'&name='+encodeURIComponent(f.name),{method:'PUT',headers:{'content-type':f.type||'application/octet-stream'},body:f}).then(function(r){return r.json().then(function(j){if(!r.ok)throw j;box.querySelector('.files').innerHTML=j.html})}).catch(function(j){err.textContent=j&&j.error==='many'?'That is as many as we can take here.':j&&j.error==='type'?f.name+' is not a picture or video we can open.':f.name+' did not go through. Please try it again.'}).then(next)})()});
F.addEventListener('click',function(e){var b=e.target.closest('[data-remove]');if(!b)return;b.disabled=true;var box=b.closest('[data-kind]');post('/setup/remove',{id:b.closest('li').dataset.id}).then(function(j){box.querySelector('.files').innerHTML=j.html}).catch(function(){b.disabled=false})});
F.addEventListener('submit',function(e){e.preventDefault();clearTimeout(t);dirty=false;var b=F.querySelector('[data-send]'),d=data();d.done=true;b.disabled=true;F.querySelector('.send .err').textContent='';post('/setup',d).then(function(j){var y=document.querySelector('[data-due]');if(y&&j.due)y.textContent=j.due;var g=document.getElementById('got');g.hidden=false;F.hidden=true;document.getElementById('ask').hidden=true;scrollTo(0,0);g.focus({preventScroll:true})}).catch(function(){F.querySelector('.send .err').textContent='That did not go through. Please try again.'}).then(function(){b.disabled=false})});
document.querySelector('[data-edit]').addEventListener('click',function(){F.hidden=false;document.getElementById('got').hidden=true;F.scrollIntoView()})})();`;

const day = at => new Date(at).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' });
// What happened with each change they asked for, in words for them, on their page and in the email. Our own notes stay with us.
// need: only they can answer it, on this same form. open: it is on us.
const WAITS = [[/photos first/, 'at least 3 photos of your own'], [/reviews from/, 'real reviews from your customers'], [/prices first/, 'your prices']];
export const asksOf = f => { if (f?.status !== 'ready') return { done: [], other: [], need: [], open: [] }; const q = g => (f.requests || []).filter(g).map(x => x.asked);
  return { done: q(x => x.state === 'done'), other: (f.requests || []).filter(x => x.state === 'other').map(x => `${x.asked}: ${x.note}`), need: [...(f.order?.left || []).flatMap(x => { const w = WAITS.find(y => y[0].test(x)); return w ? [`${x.split(': ')[0]} page: ${w[1]}`] : []; }), ...(f.requests || []).filter(x => x.state !== 'done' && x.need).map(x => x.tell ? `${x.asked}: ${x.tell}` : x.asked)], open: q(x => !['done', 'other'].includes(x.state) && !x.need) }; };
export const OPEN_LINE = 'These are not in yet. We are looking at them, and you do not have to do anything.', NEED_LINE = 'We could not finish these without you. Add what is missing to your form and your site updates.';
const asksPart = f => { const { done, other, need, open } = asksOf(f), ul = a => `<ul style="margin:6px 0 0;padding-left:20px">${a.map(q => `<li style="margin:4px 0">${esc(q)}</li>`).join('')}</ul>`, part = (t, a, l) => a.length ? `<h3 style="margin:22px 0 0">${t}</h3>${l ? `<p style="margin:6px 0 0">${l}</p>` : ''}${ul(a)}` : '';
  return part('Changes we made', done) + part('Done a different way', other) + part('We need this from you', need, NEED_LINE) + part('Still open', open, OPEN_LINE); };
export function setupPage({ base, brief: b, cart, paid, waiting, setup, due, manage, full }) {
  const v = answers(b, cart, setup), files = setup?.files || [], k = kinds(cart), sent = !!setup?.sent;
  const promise = !k.has('web') ? 'We take it from here.' : waiting ? `Your site will be ready within ${HOURS} hours after your bank payment arrives.` : `Your site will be ready within ${HOURS} hours<span data-due>${due ? `, by ${day(due)}` : ''}</span>. We email you the link.`;
  const status = waiting ? `<p class="paid">Your bank payment of ${dollars(waiting.today)} is on its way. Banks take a few days, and we start as soon as it arrives.</p>` : paid ? `<p class="paid">Paid today: ${dollars(paid.today)}.${paid.monthly ? ` Then ${dollars(paid.monthly)} a month.` : ''}</p>` : '';
  return { title: 'You are all set', js: JS.replace('BASE', JSON.stringify(base)), html: `<main class="setup"><h1>You are all set</h1>${status}
<div id="got" class="got" tabindex="-1"${sent ? '' : ' hidden'}><h2>We got your answers</h2><p>${asksOf(full).need.length ? '' : 'Nothing else to do. '}${full?.status === 'ready' && full.sent ? 'Your website is ready, the link is in your email.' : promise}</p>${asksPart(full)}<p><button type="button" class="lnk" style="padding-left:0" data-edit>Change my answers</button></p></div>
<p class="lead" id="ask"${sent ? ' hidden' : ''}>A few quick questions, about 3 minutes.${k.has('web') ? ` Your site is ready within ${HOURS} hours after you send them${waiting ? ' and your payment arrives' : ''}.` : ''} We only ask what you have not told us yet. Skip anything you want, or finish later from the link in your email.</p>
<form id="setup"${sent ? ' hidden' : ''}>${Object.keys(PARTS).filter(x => k.has(x)).map(x => `<section><h2>${PARTS[x][0]}</h2><p>${PARTS[x][1]}</p>${asked(b, cart, setup).filter(q => q.for === x).map(q => field(q, v, base, files)).join('')}</section>`).join('')}
<div class="send"><button data-send>Send my answers</button><p data-state role="status">It saves as you go.</p><p class="err" role="alert"></p></div></form>${manage && cart.monthly ? `<p class="hint" style="margin-top:40px">Need to change your card or cancel? <a href="${esc(manage)}" style="color:#1d4fd7;font-weight:600">Manage my plan</a></p>` : ''}</main>` };
}
