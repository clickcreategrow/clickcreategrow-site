// Everything around the customer's site: the live build, the "make it yours" bar, and small message pages.
import { esc, renderPage, hero, ORDER } from './render.js';
const SYS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

const LIVE_CSS = `
#ccg-live{position:fixed;left:50%;bottom:max(1.25rem,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:50;display:flex;align-items:center;gap:.8rem;background:#111214;color:#fff;border-radius:3rem;padding:.85rem 1.4rem .85rem 1.1rem;font:500 1rem/1.3 ${SYS};box-shadow:0 .6rem 2rem rgb(0 0 0/.35);width:max-content;max-width:calc(100vw - 2rem)}
#ccg-live i{flex:none;width:1.1rem;height:1.1rem;border-radius:50%;border:2.5px solid #ffffff45;border-top-color:#fff;animation:ccgspin .9s linear infinite}@keyframes ccgspin{to{transform:rotate(1turn)}}
.wait{min-height:14rem;padding:0}.wait::before{content:"";display:block;width:min(100% - 2.5rem,78rem);height:10rem;margin:2rem auto;background:var(--soft);border-radius:.5rem}
@media(prefers-reduced-motion:no-preference){.in>*{animation:ccgin .7s cubic-bezier(.23,1,.32,1) backwards}@keyframes ccgin{from{clip-path:inset(0 -2rem 100%);transform:translateY(1.5rem)}to{clip-path:inset(0 -2rem);transform:none}}}
@media(prefers-reduced-motion:reduce){#ccg-live i{animation:none!important}}`;
const LIVE_JS = `(function(){
var bar=document.getElementById('ccg-live'),msg=bar.querySelector('span'),live=true,B=BASE,es;
function node(h){var t=document.createElement('template');t.innerHTML=h;return t.content.firstElementChild}
function swap(sel,h){var old=document.querySelector(sel),n=node(h);if(old&&n)old.replaceWith(n);return n}
function smooth(f){document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches?document.startViewTransition(f):f()}
function stop(t){es&&es.close();bar.querySelector('i').remove();msg.textContent=t}
function finish(){fetch(location.pathname).then(function(r){return r.text()}).then(function(h){var d=new DOMParser().parseFromString(h,'text/html');if(!d.getElementById('site'))return location.reload();
smooth(function(){document.title=d.title;document.getElementById('theme').textContent=d.getElementById('theme').textContent;document.body.className=d.body.className;document.getElementById('site').replaceWith(d.getElementById('site'));document.querySelector('.preview').replaceWith(d.querySelector('.preview'));bar.remove();live=false;window.ccgGoogle&&ccgGoogle.paint();
var p=d.getElementById('ccg-data');if(p){document.head.append(d.getElementById('ccg-css'));var s=document.createElement('script');s.textContent=p.textContent;document.body.append(s)}})}).catch(function(){location.reload()})}
function open(){es=new EventSource(B+'/events');es.onmessage=function(e){var d=JSON.parse(e.data);
if(d.t==='status')msg.textContent=d.text;
if(d.t==='look')smooth(function(){document.getElementById('theme').textContent=d.css;document.body.className='d-'+d.design;swap('header.top',d.top);swap('footer.foot',d.foot);var end=document.getElementById('p-contact');d.order.forEach(function(k){var n=document.getElementById('p-'+k);n&&end.before(n)});window.ccgGoogle&&ccgGoogle.paint()});
if(d.t==='part'){var n=swap('#p-'+d.id,d.html);if(n)n.classList.add('in');window.ccgGoogle&&ccgGoogle.paint()}
if(d.t==='done'){es.close();msg.textContent='Your site is ready';setTimeout(finish,500)}
if(d.t==='held')stop('We have everything. We will email your preview within 72 hours.');}}
open();document.addEventListener('click',function(e){if(live&&e.target.closest('#site a'))e.preventDefault()},true);
})()`;
// The first paint is already their name, colors and photos. Parts replace the gray blocks as they are written.
export const livePage = c => renderPage(c, 'Home', { body: hero(c) + [...ORDER[c.s.design].filter(k => k !== 'google'), 'contact'].map(id => id === 'facts' ? '<section id="p-facts" hidden></section>' : `<section class="wait" id="p-${id}"></section>`).join('') })
  .replace('</head>', () => `<style>${LIVE_CSS}</style></head>`).replace('</body>', () => `<div id="ccg-live" role="status"><i></i><span>Setting up your site</span></div><script>${LIVE_JS.replace('BASE', JSON.stringify(c.base))}</script></body>`);

const PANEL_CSS = `
#ccg{position:fixed;inset:auto 0 0;z-index:60;font:400 16px/1.45 ${SYS};color:#111214;pointer-events:none;-webkit-font-smoothing:antialiased}#ccg *{font-family:inherit;letter-spacing:0;box-sizing:border-box}#ccg button,#ccg input{font:inherit;color:inherit}#ccg>*{pointer-events:auto}
#ccg .dock{width:max-content;max-width:calc(100vw - 16px);margin:0 auto max(12px,env(safe-area-inset-bottom));background:#111214;color:#fff;border-radius:18px;padding:6px;box-shadow:0 8px 32px rgb(0 0 0/.35)}#ccg .picks{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}#ccg .picks button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 14px;border:0;border-radius:12px;background:#26282c;color:#fff;font-weight:600;white-space:nowrap;cursor:pointer}#ccg .picks button[aria-pressed=true]{background:#fff;color:#111214}#ccg .picks i{width:20px;height:20px;border-radius:50%;flex:none;border:2px solid #fff;box-shadow:0 0 0 1px #0003}#ccg .picks b{font-size:21px;line-height:1}@media(max-width:480px){#ccg .dock{width:calc(100vw - 16px)}#ccg .picks{grid-template-columns:repeat(3,minmax(0,1fr))}#ccg .picks button{padding:0 4px;gap:6px}#ccg .picks b{font-size:17px}#ccg .picks i{width:16px;height:16px}}
#ccg .bar{margin:0;display:flex;gap:4px;align-items:center;justify-content:center;max-width:100%;padding-top:4px}#ccg .tabs{display:flex;overflow-x:auto;scrollbar-width:none}#ccg .bar button{border:0;background:none;min-height:44px;padding:0 13px;border-radius:11px;cursor:pointer;white-space:nowrap;font-weight:500}#ccg .bar button[aria-expanded=true],#ccg .bar button[aria-pressed=true]{background:#33363b}@media(max-width:480px){#ccg .bar button{padding:0 10px}}
@media(hover:hover){#ccg .bar button:hover{background:#2a2d31}}
#ccg .sheet{width:min(720px,calc(100vw - 16px));max-height:min(56vh,460px);overflow:auto;margin:0 auto 8px;background:#fff;border-radius:16px;padding:20px;box-shadow:0 8px 32px rgb(0 0 0/.28);transition:opacity .2s cubic-bezier(.23,1,.32,1),transform .2s cubic-bezier(.23,1,.32,1)}@starting-style{#ccg .sheet{opacity:0;transform:translateY(12px)}}#ccg .sheet[hidden]{display:none}
#ccg h2{font:650 18px/1.3 ${SYS};margin:0 0 4px;text-transform:none;color:inherit}#ccg p{margin:0 0 14px;color:#50555d;max-width:none;font-size:16px}#ccg .grid{display:grid;gap:8px;grid-template-columns:repeat(3,1fr)}@media(max-width:560px){#ccg .grid{grid-template-columns:repeat(2,1fr)}}
#ccg .opt{border:1.5px solid #d5d8dd;background:#fff;border-radius:12px;padding:12px;min-height:52px;text-align:left;cursor:pointer;display:block;width:100%}#ccg .opt[aria-pressed=true]{border-color:#2563eb;box-shadow:inset 0 0 0 1.5px #2563eb}#ccg .opt b{display:block;font-size:27px;line-height:1.15}#ccg .sw{display:flex;height:34px;border-radius:7px;overflow:hidden;margin-bottom:8px;border:1px solid #0000001f}#ccg .sw i{flex:1}#ccg .sw i:nth-child(2){flex:2}
#ccg .pics{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(104px,1fr))}#ccg .pics button{padding:0;border:0;background:#eef0f3;border-radius:9px;overflow:hidden;aspect-ratio:1;cursor:pointer}#ccg .pics img,#ccg .pics video{width:100%;height:100%;object-fit:cover;display:block}
#ccg .chk{display:flex;gap:12px;align-items:center;min-height:46px;cursor:pointer}#ccg .chk input{width:21px;height:21px;accent-color:#2563eb;flex:none}#ccg .row{display:flex;gap:8px;margin-top:10px}#ccg .row input{flex:1;min-width:0;min-height:46px;border:1.5px solid #8b919a;border-radius:10px;padding:0 12px;background:#fff}#ccg .act{border:0;background:#111214;color:#fff!important;border-radius:10px;min-height:46px;padding:0 18px;font-weight:600;cursor:pointer}#ccg .act.blue{background:#2563eb}#ccg .act.lite{background:#eceef1;color:#111214!important}#ccg button:focus-visible,#ccg input:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}
.ccg-words #site [data-text]{outline:2px dashed color-mix(in srgb,currentColor 55%,transparent);outline-offset:5px;cursor:text}.ccg-words #site [data-text]:focus{outline-style:solid}
.ccg-pics #site [data-photo]{cursor:pointer;position:relative}.ccg-pics #site [data-photo] img,.ccg-pics #site [data-photo] video{pointer-events:none}.ccg-pics .hero>.ph{z-index:0!important}.ccg-pics #site [data-photo]::before{content:"Change photo";position:absolute;z-index:3;left:12px;top:12px;background:#111214;color:#fff;font:600 15px/1 ${SYS};padding:10px 13px;border-radius:9px}`;

function panel(D) {
  const $ = s => document.querySelector(s), root = document.createElement('div'), H = document.documentElement;
  root.id = 'ccg'; root.innerHTML = '<div class="sheet" hidden role="region" aria-live="off"></div><div class="dock"><div class="picks" role="group" aria-label="Pick a look"></div><div class="bar"><div class="tabs" role="group" aria-label="Make it yours"></div></div></div>';
  document.body.append(root);
  const sheet = root.querySelector('.sheet'), tabs = root.querySelector('.tabs'), past = [];
  let E = Object.assign({ text: {}, photos: {}, off: [], added: [] }, D.edit), open = '', slot = '', queue = Promise.resolve();
  const E0 = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const picks = root.querySelector('.picks'); D.picks.forEach((p, i) => { const b = document.createElement('button'); b.dataset.pick = i; b.innerHTML = `<i style="background:linear-gradient(135deg,${p.brand} 50%,${p.second} 50%)"></i><b style="font-family:'${p.font}';font-weight:${p.weight}">Look ${i + 1}</b>`; picks.append(b); });
  [['colors', 'Colors'], ['photos', 'Photos'], ['words', 'Words'], ['services', D.isMenu ? 'Menu' : 'Services'], ['undo', 'Undo']].forEach(([k, n]) => { const b = document.createElement('button'); b.dataset.t = k; b.textContent = n; tabs.append(b); });
  const undo = tabs.querySelector('[data-t=undo]'); undo.hidden = true;

  // Save, then redraw only the site part of the page so the bar stays put.
  const save = (next, keep) => { if (!keep) past.push(JSON.stringify(E)); undo.hidden = !past.length; E = next; draw();
    queue = queue.then(async () => {
      const r = await fetch(D.base + '/edit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(next) }); if (!r.ok) throw 0;
      const doc = new DOMParser().parseFromString(await (await fetch(location.pathname)).text(), 'text/html');
      // Looking at another design keeps the visitor at the same part of the page.
      const at = scrollY > 300 && [...document.querySelectorAll('main>section[id]')].filter(n => !n.hidden && n.getBoundingClientRect().top < innerHeight / 3).pop()?.id;
      const swap = () => { const was = document.body.className; $('#theme').textContent = doc.querySelector('#theme').textContent; document.body.className = doc.body.className; $('#site').replaceWith(doc.querySelector('#site')); window.ccgGoogle?.paint(); mark(); if (at && was !== document.body.className) document.getElementById(at)?.scrollIntoView({ behavior: 'instant' }); };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) await document.startViewTransition(swap).updateCallbackDone; else swap();
    }).catch(() => { sheet.hidden = false; sheet.innerHTML = '<h2>That change did not save</h2><p>Check your connection and try it again.</p>'; });
  };
  const patch = o => save(Object.assign({}, E, o));
  const mark = () => { H.classList.toggle('ccg-words', open === 'words'); H.classList.toggle('ccg-pics', open === 'photos' && !slot);
    document.querySelectorAll('#site [data-text]').forEach(n => { if (open === 'words') { n.contentEditable = 'plaintext-only'; n.spellcheck = true; } else n.removeAttribute('contenteditable'); }); };

  const choices = () => { const own = p => p.ref.startsWith('own:'); return [...D.photos.filter(own), ...(window.ccgGoogle?.photos() || []).map((g, i) => ({ ref: 'g:' + i, src: g.src, alt: 'From Google, by ' + g.by })), ...D.photos.filter(p => !own(p))]; };
  const views = {
    colors: () => '<h2>Pick your colors</h2><p>Text stays easy to read in all of them.</p><div class="grid">' + D.looks.map((l, i) => { const p = D.picks[E.pick || 0], dark = l.flip ? !p.dark : p.dark; return `<button class="opt" data-look="${i}" aria-pressed="${(E.look || 0) === i}"><span class="sw"><i style="background:${dark ? '#17181a' : p.paper && !l.flip ? '#f8f3ea' : '#fff'}"></i><i style="background:${l.brand || p.brand}"></i><i style="background:${l.second || p.second}"></i></span>${l.flip && p.dark ? 'Light' : l.name}</button>`; }).join('') + '</div>',
    photos: () => slot ? '<h2>Choose a photo</h2>' + (D.canUpload ? '<p><label class="act" style="display:inline-flex;align-items:center;cursor:pointer">Upload your own<input type="file" accept="image/*,video/*" hidden></label></p><p>Only upload photos you took or have permission to use.</p>' : '') + '<div class="pics">' + choices().map(p => `<button data-ref="${p.ref}" aria-label="${E0(p.alt)}">${p.video ? `<video src="${p.src}" muted preload="metadata"></video>` : `<img src="${p.src}" alt="" loading="lazy">`}</button>`).join('') + '</div>'
      : `<h2>Tap any photo on the page to change it</h2><p style="margin:0">${D.ownOnly ? 'Only your own photos are on the page.' : D.googlePhotos ? 'Photos from your Google profile load by themselves. Stock photos fill any gaps.' : D.stockUsed ? 'These are free stock photos for now. Yours will look better.' : 'Your photos come first. Stock photos only fill the gaps.'}</p>`,
    words: () => '<h2>Tap any outlined text to rewrite it</h2><p style="margin:0">It saves when you tap away.</p>',
    services: () => `<h2>Did we get these right?</h2><p>We guessed this list from your type of business. Uncheck what you don't offer and add what we missed.</p>` + D.services.map((s, i) => `<label class="chk"><input type="checkbox" data-off="${i}"${E.off.includes(i) ? '' : ' checked'}>${E0(E.text[`services.items.${i}.name`] || s)}</label>`).join('') + E.added.map((s, i) => `<label class="chk"><input type="checkbox" data-add="${i}" checked>${E0(s)}</label>`).join('') + '<form class="row" data-f="add"><input maxlength="40" placeholder="Add another" aria-label="Add another"><button class="act lite">Add</button></form>'
      + `${D.google ? `<label class="chk" style="margin-top:14px"><input type="checkbox" data-goog${E.hideGoogle ? '' : ' checked'}>Show Google rating, reviews and hours</label>` : ''}<h2 style="margin-top:22px">Phone number on the site</h2><form class="row" data-f="phone"><input type="tel" value="${E0(E.phone || D.phone)}" placeholder="(305) 555-0123" aria-label="Phone number on the site"><button class="act lite">Save</button></form>`,
    get: () => D.wanted ? '<h2>You are all set</h2><p style="margin:0">We got your request and will email you to finish it.</p>' : '<h2>Get this site for $200 a month</h2><p>You are looking at Look ' + ((E.pick || 0) + 1) + '. That is the one we finish for you, and you can still ask for changes. This is your home page. When you sign up, we build the rest of your pages, connect your own domain and keep it all running. Cancel anytime. Press the button and we will email you. You do not pay anything now. This preview is up until ' + D.until + '.</p><button class="act blue" data-want>Yes, finish my site</button> <button class="act lite" data-copy>Copy link to share</button>',
  };
  const draw = () => { picks.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', (E.pick || 0) === i)); tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-expanded', b.dataset.t === open)); sheet.hidden = !open; if (open) { const y = sheet.scrollTop; sheet.innerHTML = views[open](); sheet.scrollTop = y; } mark(); };
  const show = t => { open = open === t && !slot ? '' : t; slot = ''; draw(); sheet.scrollTop = 0; };

  root.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t === 'undo') { if (past.length) save(JSON.parse(past.pop()), true); return; }
    if (d.t) return show(d.t);
    if (d.pick) return (E.pick || 0) === +d.pick || patch({ pick: +d.pick });
    if (d.look) return patch({ look: +d.look });
    if (d.ref) { const s = slot; slot = ''; return patch({ photos: Object.assign({}, E.photos, { [s]: d.ref }) }); }
    if ('copy' in d) { try { await navigator.clipboard.writeText(location.origin + D.base + '/'); b.textContent = 'Link copied'; } catch { b.textContent = location.origin + D.base + '/'; } }
    if ('want' in d) { b.disabled = true; const r = await fetch(D.base + '/want', { method: 'POST' }).catch(() => ({})); if (r.ok) { const j = await r.json(); if (j.checkout) { location.href = j.checkout; return; } D.wanted = true; draw(); } else { b.disabled = false; b.textContent = 'That did not send. Try again'; } }
  });
  root.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.off) { const i = +t.dataset.off; patch({ off: t.checked ? E.off.filter(x => x !== i) : E.off.concat(i) }); }
    if ('goog' in t.dataset) patch({ hideGoogle: !t.checked });
    if (t.dataset.add) patch({ added: E.added.filter((_, i) => i !== +t.dataset.add) });
    if (t.type === 'file' && t.files[0]) { const f = t.files[0], s = slot, l = t.parentElement; l.firstChild.textContent = 'Uploading...'; const r = await fetch(D.base + '/upload', { method: 'PUT', headers: { 'content-type': f.type }, body: f }).then(x => x.json()).catch(() => ({}));
      if (r.ok) { D.photos.unshift({ ref: r.ref, src: D.base + '/media/' + r.ref.slice(4) + '?w=720', alt: 'Your photo', video: f.type.startsWith('video') }); slot = ''; patch({ photos: Object.assign({}, E.photos, { [s]: r.ref }) }); } else l.firstChild.textContent = 'That file did not upload. Try another'; }
  });
  root.addEventListener('submit', e => { e.preventDefault(); const v = e.target.querySelector('input').value.trim(); if (!v) return; if (e.target.dataset.f === 'add') patch({ added: E.added.concat(v) }); else if (v.replace(/\D/g, '').length >= 10) patch({ phone: v }); });
  document.addEventListener('click', e => {
    const p = open === 'photos' && e.target.closest('#site [data-photo]'), w = open === 'words' && e.target.closest('#site [data-text]');
    if (p) { e.preventDefault(); slot = p.dataset.photo; draw(); sheet.scrollTop = 0; } else if (w) e.preventDefault();
  }, true);
  document.addEventListener('click', e => { if (e.target.closest('[data-want-bar]')) show('get'); });
  addEventListener('ccg-page', () => { slot = ''; draw(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.text) { e.preventDefault(); e.target.blur(); } if (e.key === 'Escape' && open) { slot = ''; open = ''; draw(); } });
  document.addEventListener('focusin', e => { if (e.target.dataset?.text) e.target.dataset.was = e.target.textContent; });
  document.addEventListener('focusout', e => { const n = e.target; if (!n.dataset?.text || n.dataset.was === undefined) return; const v = n.textContent.trim(), was = n.dataset.was; delete n.dataset.was; if (!v) n.textContent = was; else if (v !== was) patch({ text: Object.assign({}, E.text, { [n.dataset.text]: v }) }); });
}
export const ownerPanel = data => `<style id="ccg-css">${data.picks.map(p => p.face.replaceAll('/_a/', data.base + '/_a/')).join('')}${PANEL_CSS}</style><script id="ccg-data">(${panel.toString()})(${JSON.stringify(data).replace(/</g, '\\u003c')})</script>`;

const card = inner => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ClickCreateGrow preview</title><style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#fff;color:#16161a;font:1.125rem/1.6 ${SYS};padding:2rem;box-sizing:border-box}main{max-width:34rem}h1{font-size:clamp(1.9rem,5vw,2.8rem);line-height:1.1;letter-spacing:-.02em;margin:0 0 1rem;text-wrap:balance}a{color:#1d4ed8}button,.b{display:inline-block;background:#2563eb;color:#fff;border:0;border-radius:3rem;padding:.9rem 1.7rem;font:600 1.0625rem/1.2 ${SYS};cursor:pointer;text-decoration:none}</style></head><body><main>${inner}</main></body></html>`;
export const notePage = (h, p, link) => card(`<h1>${esc(h)}</h1><p>${esc(p)}</p>${link ? `<a class="b" href="${esc(link)}">Go to the home page</a>` : ''}`);
// Approval needs a button press, because email apps open links by themselves to scan them.
export const approvePage = (r, view) => card(r.status === 'ready' ? `<h1>Sent</h1><p>${esc(r.brief.name)} is getting the link for ${esc(r.brief.business)} at ${esc(r.brief.email)}.</p>`
  : r.status === 'building' ? '<h1>Building it again</h1><p>You will get an email when it is done.</p>'
  : `<h1>${esc(r.brief.business)}</h1><p>${r.status === 'held' ? `This one stopped: ${esc(r.why)}` : 'Look it over. If it is good, press Send.'}</p>${r.spec ? `<p><a href="${esc(view)}" target="_blank">Open the preview</a></p>` : ''}<form method="post"><button>${r.spec ? 'Send it to the customer' : 'Try building it again'}</button></form>`);
export const expiredPage = (r, owner, base) => card(`<h1>This preview has expired</h1><p>${owner ? `We still have the site for ${esc(r.brief.business)}. If you want it, press the button and we will bring it back and finish it with you.` : 'Ask the person who sent you this link, or make your own at clickcreategrow.com.'}</p>${owner ? `<form method="post" action="${esc(base)}/want"><button>I want this one</button></form>` : ''}`);
