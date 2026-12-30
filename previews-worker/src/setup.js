// The short form right after paying. It asks only about what they bought, starts with what we already know, saves by itself and can be finished
// any time from the email. Nothing in it is required, so nobody is ever stuck, and nobody has to email us their details.
import { esc } from './render.js';
import { dollars } from './prices.js';

const kinds = c => new Set((c?.lines || []).map(l => l.key.replace(/\d+$/, '')));
const line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n), text = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, ' ').trim().slice(0, n);

// Every question, in the order it is asked. `for`: the thing they bought. `start`: what we already know. `us`: its name in our own email.
const Q = [
  { for: 'web', key: 'address_kind', us: 'Web address', pick: [['new', 'I need one'], ['have', 'I already have one']], start: () => 'new', label: 'Your web address' },
  { for: 'web', key: 'domain', us: 'Address they want', label: 'Which one?', hint: 'Like yourbusiness.com. If you need one, we get it for you, in your name. If that one is taken, we show you what is free.', place: 'yourbusiness.com', n: 120, type: 'url' },
  { for: 'web', key: 'phone', us: 'Phone on the site', label: 'Phone number for your site', start: b => b.phone, n: 30, type: 'tel' },
  { for: 'web', key: 'address', us: 'Street address', label: 'Street address', hint: 'Leave it empty if you go to your customers.', n: 160, auto: 'street-address' },
  { for: 'web', key: 'hours', us: 'Hours', label: 'Hours', place: 'Mon to Fri 9 to 6\nSat 10 to 2', n: 400, rows: 3 },
  { for: 'web', key: 'photos', files: 'photo', us: 'Photos', label: 'Photos or videos', hint: 'Your work, your place, your team. If you skip this, we keep the ones in your preview.', many: true },
  { for: 'web', key: 'logofile', files: 'logo', us: 'Logo', label: 'Your logo', hint: 'If you skip this, we keep the one in your preview.', skip: (b, k) => b.logoKey || k.has('logo') },
  { for: 'web', key: 'notes', us: 'Wants changed', label: 'Anything you want different?', place: 'Example: take out catering and add our lunch special', n: 1500, rows: 4 },
  { for: 'logo', key: 'logo_colors', us: 'Colors', label: 'Colors you like', place: 'Example: dark green and gold', n: 200 },
  { for: 'logo', key: 'logo_idea', us: 'Idea', label: 'Anything you want in it?', place: 'Example: a palm tree, or just our name', n: 600, rows: 3 },
  { for: 'logo', key: 'logopics', files: 'idea', us: 'Logos they like', label: 'Logos you like', hint: 'A picture of any logo whose style you like.', many: true },
  { for: 'mct', key: 'mct_phone', us: 'Number customers call', label: 'The number your customers call', start: b => b.phone, n: 30, type: 'tel' },
  { for: 'mct', key: 'mct_text', us: 'The text', label: 'The text they get when you miss a call', start: b => `Hi, this is ${b.business}. Sorry we missed your call. How can we help?`, n: 300, rows: 3 },
  { for: 'lead', key: 'lead_who', us: 'Best customers', label: 'Who are your best customers?', place: 'Example: offices with 20 or more people', n: 600, rows: 3 },
  { for: 'lead', key: 'lead_where', us: 'Area', label: 'Where should we look?', start: b => b.city, n: 200 },
  { for: 'cards', key: 'card_name', us: 'Name on the card', label: 'Name on the card', start: b => b.name, n: 80, auto: 'name' },
  { for: 'cards', key: 'card_title', us: 'Title', label: 'Title', place: 'Example: Owner', n: 80 },
  { for: 'cards', key: 'card_phone', us: 'Phone', label: 'Phone', start: b => b.phone, n: 30, type: 'tel' },
  { for: 'cards', key: 'card_email', us: 'Email', label: 'Email', start: b => b.email, n: 160, type: 'email' },
  { for: 'cards', key: 'card_ship', us: 'Ship to', label: 'Where do we ship them?', place: 'Street, city, state and ZIP', n: 240, rows: 2, auto: 'shipping street-address' },
];
const PARTS = { web: ['Your website', 'We already have your home page. This is for the rest.'], logo: ['Your logo', 'You see it before we use it.'], mct: ['Missed-call text back', 'We wrote the text for you. Change it if you want.'], lead: ['Lead finder', 'So we look for the right people.'], cards: ['Your business cards', 'You see the design before we print.'] };

const asked = (b, c) => { const k = kinds(c); return Q.filter(q => k.has(q.for) && !q.skip?.(b, k)); };
export const answers = (b, c, setup) => Object.fromEntries(asked(b, c).filter(q => !q.files).map(q => [q.key, setup?.v?.[q.key] ?? q.start?.(b) ?? '']));
// Only the questions they were asked, cut to size. Anything else a browser sends is dropped.
export const cleanAnswers = (b, c, d) => Object.fromEntries(asked(b, c).filter(q => !q.files && typeof d?.[q.key] === 'string').map(q => [q.key, q.pick ? (q.pick.some(x => x[0] === d[q.key]) ? d[q.key] : q.pick[0][0]) : q.rows ? text(d[q.key], q.n) : line(d[q.key], q.n)]));
export const FILE_KINDS = { photo: 24, logo: 1, idea: 6 };
export const canUpload = (b, c, kind) => asked(b, c).some(q => q.files === kind);
// The answers, grouped by what they bought, for our own email.
export function setupRows(b, c, setup) {
  const v = answers(b, c, setup), files = setup?.files || [];
  return Object.keys(PARTS).filter(k => kinds(c).has(k)).map(k => [PARTS[k][0].replace('Your w', 'W').replace('Your l', 'L').replace('Your b', 'B'), asked(b, c).filter(q => q.for === k).map(q => {
    if (!q.files) return [q.us, q.pick ? (v[q.key] === 'have' ? 'already has one' : 'needs a new one') : v[q.key] || (['domain', 'card_ship', 'lead_who'].includes(q.key) ? 'not given yet' : '')];
    const n = files.filter(f => f.kind === q.files).length; return [q.us, n ? `${n} sent` : q.files === 'photo' ? 'keep the ones in the preview' : ''];
  })]);
}

const thumb = (base, f) => `<li data-id="${f.id}">${/^image\//.test(f.type) ? `<img src="${base}/media/up-${f.id}?w=240" alt="">` : '<i>Video</i>'}<span>${esc(f.name)}</span><button type="button" class="lnk" data-remove>Remove</button></li>`;
export const fileList = (base, files, kind) => files.filter(f => f.kind === kind).map(f => thumb(base, f)).join('');
function field(q, v, base, files) {
  const id = 's_' + q.key, hint = q.hint ? `<p class="hint" id="${id}_h">${esc(q.hint)}</p>` : '', by = q.hint ? ` aria-describedby="${id}_h"` : '';
  if (q.pick) return `<fieldset><legend>${q.label}</legend><div class="two">${q.pick.map(([k, t]) => `<label><input type="radio" name="${q.key}" value="${k}"${v[q.key] === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  if (q.files) return `<div class="f" data-kind="${q.files}"><b class="lab" id="${id}_l">${q.label}</b>${hint}<ul class="files">${fileList(base, files, q.files)}</ul><label class="drop"><input type="file" accept="image/*${q.files === 'photo' ? ',video/mp4,video/quicktime' : ''}"${q.many ? ' multiple' : ''} aria-labelledby="${id}_l"${by}><span>${q.many ? 'Add files' : 'Add a file'}</span></label><p class="err" role="alert"></p></div>`;
  const common = `id="${id}" name="${q.key}" maxlength="${q.n}"${by}${q.place ? ` placeholder="${esc(q.place).replace(/\n/g, '&#10;')}"` : ''}`;
  return `<div class="f"><label class="lab" for="${id}">${q.label}</label>${hint}${q.rows ? `<textarea ${common} rows="${q.rows}"${q.auto ? ` autocomplete="${q.auto}"` : ''}>${esc(v[q.key])}</textarea>` : `<input ${common} type="${q.type === 'url' ? 'text' : q.type || 'text'}"${q.type === 'url' ? ' inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false"' : q.type === 'tel' ? ' autocomplete="tel"' : q.type === 'email' ? ' autocomplete="email"' : q.auto ? ` autocomplete="${q.auto}"` : ''} value="${esc(v[q.key])}">`}</div>`;
}
export const SETUP_CSS = `.setup{width:min(100% - 40px,680px);margin:auto;padding:clamp(36px,6vw,72px) 0 72px}.setup .paid{margin-top:14px!important;font-weight:600}.setup .lead{font-size:19px;color:#4b5058;margin-top:12px!important}
#ccg-owner .setup section{border-top:3px solid #16161a;margin-top:44px;padding-top:18px}#ccg-owner .setup h2{font-size:28px}#ccg-owner .setup h2+p{color:#4b5058;margin-top:6px}#ccg-owner .setup .hint{color:#4b5058;font-size:16px;margin:2px 0 0}.setup .f,.setup fieldset{margin:26px 0 0;border:0;padding:0;min-width:0}#ccg-owner .setup .lab,.setup legend{display:block;font:700 18px/1.35 var(--f);padding:0}
#ccg-owner .setup :is(input:not([type=radio]):not([type=file]),textarea){display:block;width:100%;min-height:54px;margin:10px 0 0;font:400 17px/1.5 var(--f);color:#16161a;background:#fff;border:1.5px solid #8b919a;border-radius:12px;padding:13px 16px}#ccg-owner .setup textarea{min-height:0}.setup ::placeholder{color:#6b7280;opacity:1}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}#ccg-owner .two label{display:flex;align-items:center;gap:10px;min-height:54px;padding:10px 14px;border:1.5px solid #8b919a;border-radius:12px;cursor:pointer;font-weight:600;font-size:17px;line-height:1.25}#ccg-owner .two label:has(:checked){border-color:#2563eb;background:#f5f8ff;box-shadow:inset 0 0 0 1px #2563eb}.two input{width:22px;height:22px;margin:0;flex:none;accent-color:#2563eb}
.drop{position:relative;display:inline-flex;margin-top:12px!important}.drop input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}.drop span{display:flex;align-items:center;min-height:50px;padding:0 22px;border-radius:12px;background:#e6e9ee;font-weight:700}.drop:hover span{background:#dce0e7}.drop:has(:focus-visible) span{outline:3px solid #60a5fa;outline-offset:2px}.drop.busy{opacity:.6;pointer-events:none}
.files{display:grid;gap:10px}.files:not(:empty){margin-top:12px!important}#ccg-owner .files li{display:flex;align-items:center;gap:14px}.files :is(img,i){width:72px;height:54px;object-fit:cover;border-radius:8px;background:#e6e9ee;flex:none;display:grid;place-items:center;font-style:normal;font-size:14px}.files span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ccg-owner .files button.lnk{margin-left:auto;flex:none}#ccg-owner .setup .err{margin:10px 0 0}
.send{margin-top:44px;display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px}.send p{color:#4b5058}@media(max-width:599px){#ccg-owner .send button{width:100%;min-height:56px;font-size:18px}}.got{border:1.5px solid #dfe2e6;border-radius:16px;padding:22px;margin-top:28px}.got:focus{outline:0}#ccg-owner .got h2{font-size:24px}#ccg-owner .got p{margin-top:6px;color:#4b5058}`;

const JS = `(function(){var B=BASE,F=document.getElementById('setup'),say=F.querySelector('[data-state]'),t,dirty=false;
function data(){var d={};new FormData(F).forEach(function(v,k){if(typeof v==='string')d[k]=v});return d}
function post(p,d,keep){return fetch(B+p,{method:'POST',keepalive:!!keep,headers:{'content-type':'application/json'},body:JSON.stringify(d)}).then(function(r){return r.json().then(function(j){if(!r.ok)throw j;return j})})}
function save(keep){clearTimeout(t);if(!dirty)return;dirty=false;post('/setup',data(),keep).then(function(){say.textContent='Saved. You can come back any time.'}).catch(function(){dirty=true;say.textContent='That did not save. Check your connection.'})}
F.addEventListener('input',function(e){if(e.target.type==='file')return;dirty=true;clearTimeout(t);t=setTimeout(save,900)});addEventListener('pagehide',function(){save(true)});
F.addEventListener('change',function(e){if(e.target.type!=='file')return;var x=e.target,box=x.closest('[data-kind]'),err=box.querySelector('.err'),drop=box.querySelector('.drop'),label=drop.querySelector('span'),was=label.textContent,list=[].slice.call(x.files),n=0;err.textContent='';drop.classList.add('busy');
(function next(){var f=list[n++];if(!f){drop.classList.remove('busy');label.textContent=was;x.value='';return}label.textContent='Sending '+n+' of '+list.length;if(f.size>95e6){err.textContent=f.name+' is too big. The limit is 95 MB.';return next()}
fetch(B+'/setup/file?kind='+box.dataset.kind+'&name='+encodeURIComponent(f.name),{method:'PUT',headers:{'content-type':f.type||'application/octet-stream'},body:f}).then(function(r){return r.json().then(function(j){if(!r.ok)throw j;box.querySelector('.files').innerHTML=j.html})}).catch(function(j){err.textContent=j&&j.error==='many'?'That is as many as we can take here.':j&&j.error==='type'?f.name+' is not a picture or video we can open.':f.name+' did not go through. Please try it again.'}).then(next)})()});
F.addEventListener('click',function(e){var b=e.target.closest('[data-remove]');if(!b)return;b.disabled=true;var box=b.closest('[data-kind]');post('/setup/remove',{id:b.closest('li').dataset.id}).then(function(j){box.querySelector('.files').innerHTML=j.html}).catch(function(){b.disabled=false})});
F.addEventListener('submit',function(e){e.preventDefault();clearTimeout(t);dirty=false;var b=F.querySelector('[data-send]'),d=data();d.done=true;b.disabled=true;F.querySelector('.send .err').textContent='';post('/setup',d).then(function(){var g=document.getElementById('got');g.hidden=false;F.hidden=true;document.getElementById('ask').hidden=true;scrollTo(0,0);g.focus({preventScroll:true})}).catch(function(){F.querySelector('.send .err').textContent='That did not go through. Please try again.'}).then(function(){b.disabled=false})});
document.querySelector('[data-edit]').addEventListener('click',function(){F.hidden=false;document.getElementById('got').hidden=true;F.scrollIntoView()})})();`;

export function setupPage({ base, brief: b, cart, paid, waiting, setup }) {
  const v = answers(b, cart, setup), files = setup?.files || [], k = kinds(cart), sent = !!setup?.sent;
  const status = waiting ? `<p class="paid">Your bank payment of ${dollars(waiting.today)} is on its way. Banks take a few days, and we start as soon as it arrives.</p>` : paid ? `<p class="paid">Paid today: ${dollars(paid.today)}.${paid.monthly ? ` Then ${dollars(paid.monthly)} a month.` : ''}</p>` : '';
  return { title: 'You are all set', js: JS.replace('BASE', JSON.stringify(base)), html: `<main class="setup"><h1>You are all set</h1>${status}
<div id="got" class="got" tabindex="-1"${sent ? '' : ' hidden'}><h2>We got your answers</h2><p>Nothing else to do. ${k.has('web') ? 'We build your other pages, and you see the full site before it goes online.' : 'We take it from here.'}</p><p><button type="button" class="lnk" style="padding-left:0" data-edit>Change my answers</button></p></div>
<p class="lead" id="ask"${sent ? ' hidden' : ''}>Last thing: a few quick questions. It takes about 3 minutes. Skip anything you want, and come back any time from the link in your email.</p>
<form id="setup"${sent ? ' hidden' : ''}>${Object.keys(PARTS).filter(x => k.has(x)).map(x => `<section><h2>${PARTS[x][0]}</h2><p>${PARTS[x][1]}</p>${asked(b, cart).filter(q => q.for === x).map(q => field(q, v, base, files)).join('')}</section>`).join('')}
<div class="send"><button data-send>Send my answers</button><p data-state role="status">It saves as you go.</p><p class="err" role="alert"></p></div></form></main>` };
}
