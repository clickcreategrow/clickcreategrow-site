// The private page for trying the builder before it is connected to the website. Only exists while TEST = "1".
import { esc } from './render.js';
import { TRADES } from './trades.js';
export const testPage = () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Try the preview builder</title><style>
*{box-sizing:border-box}body{margin:0;background:#f3f4f6;color:#111;font:17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:560px;margin:0 auto;padding:40px 20px 60px}h1{font-size:30px;line-height:1.15;margin:0 0 8px}p{margin:0 0 24px;color:#4b5563}
form{background:#fff;border-radius:14px;padding:24px;display:grid;gap:18px}label{display:grid;gap:6px;font-weight:600}small{font-weight:400;color:#4b5563;font-size:15px}input,textarea{font:inherit;width:100%;padding:12px 14px;border:1px solid #9ca3af;border-radius:9px;background:#fff;color:#111}textarea{min-height:96px;resize:vertical}
:focus-visible{outline:3px solid #2563eb;outline-offset:2px}button{font:inherit;font-weight:700;min-height:52px;border:0;border-radius:9px;background:#2563eb;color:#fff;cursor:pointer}button:disabled{opacity:.6;cursor:default}#msg{margin:0;color:#b42318;font-weight:600}#msg:empty{display:none}</style></head><body><main>
<h1>Try the preview builder</h1><p>Only you can use this page. Every try uses a little of your Claude credit, and all emails go to the business inbox.</p>
<form><label>Test password<input name="password" type="password" autocomplete="current-password" required></label>
<label>Business name<input name="business" maxlength="80" required></label>
<label>What do they do?<input name="industry" list="t" maxlength="60" required></label><datalist id="t">${Object.keys(TRADES).map(t => `<option value="${esc(t)}">`).join('')}</datalist>
<label>City<input name="city" maxlength="80" placeholder="Hialeah, FL" required></label>
<label>Colors<small>Optional. Leave it empty and the trade decides.</small><input name="colors" maxlength="120" placeholder="Red and green"></label>
<label>About the business<small>Optional. Only things that are true.</small><textarea name="about" maxlength="1500"></textarea></label>
<p id="msg" role="alert"></p><button>Build it</button></form></main><script>
const f=document.forms[0],m=document.getElementById('msg'),b=f.querySelector('button');
const say={password:'That password is not right.',not_configured:'The Claude key or the test password is not in Cloudflare yet.',busy:'That is the limit for today.',too_many:'That is the limit for today.',slow_down:'Too many tries. Wait a minute.'};
f.onsubmit=async e=>{e.preventDefault();b.disabled=true;b.textContent='Starting';m.textContent='';let r={};
try{r=await(await fetch('/test/start',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))})).json()}catch{}
if(r.ok){location.href=r.url;return}m.textContent=say[r.error]||'That did not work. Try again.';b.disabled=false;b.textContent='Build it'};
addEventListener('pageshow',()=>{b.disabled=false;b.textContent='Build it'});</script></body></html>`;
