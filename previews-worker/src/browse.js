// Opens a page in Cloudflare's browser, as a phone or a computer, tries what maker.js asks for and brings back pictures. Free: 10 minutes a day, one page every 10 seconds.
import { probeScript, readProbe, STILL } from './maker.js';

export const DEVICES = { phone: { width: 390, height: 844, isMobile: true, hasTouch: true }, computer: { width: 1280, height: 800 } };
const TILE = 1500, MOST = { phone: 6, computer: 5 };
const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
async function ask(env, action, options) {
  for (let i = 0; i < 5; i++) {
    const x = await env.BROWSER.quickAction(action, options), t = await x.text(); if (x.ok) { const j = JSON.parse(t); return j.result ?? j; }
    console.error('browser', action, x.status, t.slice(0, 200)); if (x.status !== 429 || /today|daily|time limit/i.test(t)) return null; await new Promise(f => setTimeout(f, 11_000));
  }
  return null;
}
// Pressing and moving need the page as it really runs; the picture is taken with everything standing still.
export const lively = t => t.click.length > 0 || t.expect === 'moves';
export async function browse(env, { url, device, tests = [], keep = null, label = '' }) {
  if (!env.BROWSER || env.PICTURES !== '1') return null; const base = { url, viewport: DEVICES[device], gotoOptions: { waitUntil: 'load', timeout: 30_000 }, waitForSelector: { selector: '#ccg-probe', timeout: 45_000 }, actionTimeout: 90_000 };
  try {
    const live = tests.filter(lively), still = tests.filter(t => !lively(t)); let first = null;
    if (live.length) { const r = await ask(env, 'content', { ...base, addScriptTag: [{ content: probeScript(live, null, DEVICES[device].width) }] }); first = readProbe(typeof r === 'string' ? r : r?.content); if (!first) return null; }
    const r = await ask(env, 'snapshot', { ...base, formats: ['content', 'screenshot'], addStyleTag: [{ content: STILL }], addScriptTag: [{ content: probeScript(still, keep, DEVICES[device].width) }], screenshotOptions: { type: 'jpeg', quality: 78, fullPage: true } }), probe = readProbe(r?.content); if (!probe || !r.screenshot) return null;
    const raw = Uint8Array.from(atob(r.screenshot.replace(/^data:[^,]+,/, '')), c => c.charCodeAt(0)), w = DEVICES[device].width, n = Math.min(MOST[device], Math.ceil((probe.h || TILE) / TILE)), pics = [];
    for (let i = 0; i < n; i++) try {
      const height = Math.min(TILE, probe.h - i * TILE); if (height < 40) break;
      const o = n > 1 && env.IMAGES ? await (await env.IMAGES.input(new Blob([raw]).stream()).transform({ trim: { top: i * TILE, left: 0, width: w, height } }).output({ format: 'image/jpeg', quality: 72 })).response().arrayBuffer() : raw.buffer;
      pics.push({ label: `${label}${device}, part ${i + 1} of ${n}:`, type: 'image/jpeg', data: b64(o) }); if (n > 1 && !env.IMAGES) break;
    } catch (e) { console.error('picture part', e?.message); if (!pics.length) pics.push({ label: `${label}${device}:`, type: 'image/jpeg', data: b64(raw.buffer) }); break; }
    return { probe: { ...probe, tests: [...(first?.tests || []), ...probe.tests], errors: [...new Set([...(first?.errors || []), ...probe.errors])] }, pics };
  } catch (e) { console.error('browser', e?.message); return null; }
}
