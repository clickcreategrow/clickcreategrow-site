// Charlie: turns the preview a customer chose into their full website, up to 4 pages.
// The home page stays exactly as they approved it. The AI writes only the inner pages, with the same fact rules as the preview,
// and code draws them. siteFiles() returns plain files, so the site can live on any host.
import { toSpanish } from './spanish.js';
import { tidy, problems, knownText } from './check.js';
import { pageSlug, slugify } from './brief.js';
import { RULES, getPath } from './spec.js';
import { sitePages, extraCount, pageKind } from './trades.js';
import { context, renderPage, applyEdit, photoPool, esc, NOTE } from './render.js';
import { applyMade } from './maker.js';

const S = { type: 'string' }, arr = items => ({ type: 'array', items }), obj = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const INCLUDED = 4; // pages in the plan, the home page counts as one. Extra pages are paid for one by one.
const line = (v, n) => tidy(String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' '), n);

/* ---------- what they told us after paying ---------- */
// Nothing here is guessed. A page we could only fill with made-up or borrowed things is left out, and `left` says why.
export function cleanOrder(o, brief, spec, tabs) {
  const own = brief.media.filter(m => m.type.startsWith('image/')).length, left = [];
  const asked = (Array.isArray(o?.pages) ? o.pages : []).map(p => line(p, 40)).filter(p => p && !/^home$/i.test(p)), extra = Math.max(0, Math.min(8, Math.floor(+o?.extraPages) || extraCount(tabs)));
  const seen = new Set(['']), pages = [];
  for (const p of asked.length ? asked : sitePages(brief, spec, tabs).slice(1).map(p => p.name)) {
    const at = pageSlug(p); if (seen.has(at)) continue; seen.add(at);
    if (/^(reviews?|testimonials)$/i.test(p)) left.push(`${p}: needs real reviews from the customer first.`);
    else if (/^(prices|pricing|rates)$/i.test(p) && !spec.services.items.some(x => x.price)) left.push(`${p}: needs their prices first.`);
    else if (pageKind(p) === 'gallery' && own < 3) { // they paid for this page, so another one that needs nothing from them holds its place
      const names = (asked.length ? asked : sitePages(brief, spec, tabs).map(x => x.name)).map(pageKind), stand = !names.includes('about') ? 'About' : brief.where !== 'visit' && !names.includes('towns') ? 'Service area' : '';
      if (stand && !seen.has(pageSlug(stand))) { seen.add(pageSlug(stand)); pages.push(stand); } left.push(`${p}: needs at least 3 of their own photos first.${stand ? ` A page called ${stand} is there until they send them.` : ''}`); }
    else if (pages.length >= INCLUDED - 1 + extra) left.push(`${p}: over the ${INCLUDED + extra} pages they have.`);
    else pages.push(p);
  }
  const phone = String(o?.phone || '');
  return { pages, left, phone: phone.replace(/\D/g, '').length >= 10 ? line(phone, 30) : '', email: /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(String(o?.email || '').trim()) ? o.email.trim().slice(0, 160) : '',
    address: line(o?.address, 160), hours: (Array.isArray(o?.hours) ? o.hours : String(o?.hours || '').split(/\n/)).map(x => line(x, 60)).filter(Boolean).slice(0, 8), notes: line(o?.notes, 6000), wishes: Array.isArray(o?.wishes) ? o.wishes : [], noPhone: o?.noPhone === true, story: line(o?.story, 1500),
    domain: /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(String(o?.domain || '')) ? o.domain.toLowerCase() : '' };
}
// The preview's brief with the new pages and answers added.
export const siteBrief = (brief, order) => ({ ...brief, pages: ['Home', ...order.pages], phone: order.noPhone ? '' : order.phone || brief.phone });
// Words the owner typed into the preview, the list of services they left on it and the new answers are facts too.
export const siteKnown = (brief, order, edit = {}, site) => [knownText(brief, site), ...[...Object.values(edit.text || {}), ...(edit.added || []), order.notes, order.story, order.address, ...order.hours].map(x => knownText({ business: x, city: '', trade: '', about: '', pages: [], media: [] }))].join(' | ');

/* ---------- what the AI writes ---------- */
const has = (order, ...k) => order.pages.some(x => k.includes(pageKind(x))), own = order => order.pages.filter(p => pageKind(p) === 'own');
const item = obj({ name: S, short: S, text: S, points: arr(S) }), part = obj({ title: S, text: S });
export const siteSchema = order => obj({
  ...(has(order, 'list') ? { services: obj({ title: S, intro: S, items: arr(item) }) } : {}),
  ...(has(order, 'about') ? { about: obj({ title: S, intro: S, parts: arr(part) }) } : {}),
  ...(has(order, 'reach', 'place', 'towns') ? { contact: obj({ title: S, intro: S }) } : {}),
  ...(own(order).length ? { pages: arr(obj({ name: S, title: S, intro: S, parts: arr(part) })) } : {}),
  descriptions: arr(obj({ page: S, text: S })),
});
export const SITE_SYSTEM = `You write the inner pages of a small-business website. The owner has already approved the home page; you get its final words. Return one JSON object with the words for the other pages. Our templates draw them.

${RULES}

THE HOME PAGE IS DONE
Keep its voice. Never repeat its sentences: someone who clicks through wants more than they just read. The owner has confirmed the services list, so use exactly those names, in that order, and add none. If the owner gave little to go on, write less rather than inventing. what_they_want_on_these_pages holds their own requests: do each one on the page it names, as far as the facts go. Never write about what is missing: no line may say that a story, photos or details will come later, that the page waits for something, or that something deserves to be told. If they want a story told and gave no facts for it, write the page from what you know and leave the story out. Do each request in their words where they gave some. how_they_started is their own story: the home page tells it short, so when there is an About page tell all of it there, first, with every detail they gave and not one more. Prices are drawn beside each name by our templates, so do not repeat them in the text.

LENGTHS (characters)
services.title 8-40, intro 70-170. For each service: name exactly as given, short 45-105 (one plain line), text 170-360 (what the job is, when people need it, what they should tell you), points 3 or 4 entries of 14-60 each naming ordinary things that belong to that service; no promises. For a menu, describe the food and leave points empty.
about.title 10-44, intro 60-150 (the one sentence that sums the business up, using what the owner told you), parts: 2 or 3, title 6-36, text 160-420. With few facts, write about what it is like to deal with the business in general terms and what to have ready, never about its history or people.
contact.title 10-44, intro 50-150.
pages: one entry per name in other_pages, same names, same order; title 6-44, intro 60-180, 3 or 4 parts, title 4-36, text 100-320.
descriptions: one per name in all_pages, text 90-150, for search results. Each one different.`;
export function sitePrompt(brief, order, home, current) {
  return JSON.stringify({ business: brief.business, trade: brief.trade, city: brief.city || null, about_in_their_words: brief.about || null, more_from_the_owner: order.notes || null, how_they_started: order.story || null, what_they_want_on_these_pages: order.wishes?.length ? order.wishes : null, added_to_the_home_page: home.extra?.length ? home.extra : null, hours: order.hours.length ? order.hours : null, address: order.address || null,
    phone_on_site: !!brief.phone, all_pages: order.pages, other_pages: own(order), their_old_website: current?.text || null,
    approved_home_page: { headline: home.headline, intro: home.intro, services: home.services.items.map(({ name, text, price }) => ({ name, text, ...(price ? { price } : {}) })), about: home.about, steps: home.steps.items, questions: home.tips.items } }, null, 1);
}

/* ---------- shape, checks and safe lines ---------- */
const low = s => /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s, end = s => s.replace(/\.$/, '');
export function safeSite(brief, order, home) {
  const ask = brief.phone ? 'Call us or send a message' : 'Send us a message', where = brief.city ? ` in ${brief.city.split(',')[0]}` : '';
  const about = (page, t) => ({ page, text: `${t} ${ask} with any question.`.slice(0, 155) });
  return {
    services: { title: end(home.services.title), intro: `Here is what we do${where}. ${ask} if you don't see what you need.`, items: home.services.items.map(x => ({ name: x.name, short: x.text || `Ask us about ${low(x.name)}.`, text: x.text || `Ask us about ${low(x.name)}. ${ask} and we will talk it through with you.`, points: [] })) },
    about: { title: end(home.about.title), intro: `We are ${brief.business}${where}.`, parts: [{ title: 'What we do', text: home.about.text }] },
    contact: { title: end(home.contact.title), intro: home.contact.text },
    pages: own(order).map(name => ({ name, title: name, intro: `${ask} to ask about ${low(name)}.`, parts: [] })),
    descriptions: order.pages.map(p => pageKind(p) === 'list' ? about(p, `${home.services.items.slice(0, 3).map(x => x.name).join(', ')} and more from ${brief.business}${where}.`) : about(p, `${pageKind(p) === 'about' ? `About ${brief.business}` : p === 'Contact' ? `Contact ${brief.business}` : `${p} at ${brief.business}`}${where}.`)),
  };
}
export function normalizeSite(raw, brief, order, home) {
  const safe = safeSite(brief, order, home), r = raw || {}, t = (v, n, d) => line(v, n) || d, parts = (a, n) => (Array.isArray(a) ? a : []).slice(0, n).map(x => ({ title: end(line(x?.title, 44)), text: line(x?.text, 480) })).filter(x => x.title && x.text);
  const find = (a, name, key) => (Array.isArray(a) ? a : []).find(x => slugify(x?.[key]) === slugify(name));
  return {
    // The approved list decides which services exist. The AI can only add words to them.
    services: { title: end(t(r.services?.title, 46, safe.services.title)), intro: t(r.services?.intro, 200, safe.services.intro), items: safe.services.items.map(s => { const x = find(r.services?.items, s.name, 'name'); return x ? { name: s.name, short: t(x.short, 125, s.short), text: t(x.text, 420, s.text), points: (Array.isArray(x.points) ? x.points : []).slice(0, 4).map(p => end(line(p, 66))).filter(Boolean) } : s; }) },
    about: { title: end(t(r.about?.title, 50, safe.about.title)), intro: t(r.about?.intro, 180, safe.about.intro), parts: parts(r.about?.parts, 3).length ? parts(r.about.parts, 3) : safe.about.parts },
    contact: { title: end(t(r.contact?.title, 50, safe.contact.title)), intro: t(r.contact?.intro, 180, safe.contact.intro) },
    pages: safe.pages.map(s => { const x = find(r.pages, s.name, 'name'); return x ? { name: s.name, title: end(t(x.title, 50, s.title)), intro: t(x.intro, 210, s.intro), parts: parts(x.parts, 5) } : s; }),
    descriptions: safe.descriptions.map(s => ({ page: s.page, text: t(find(r.descriptions, s.page, 'page')?.text, 158, s.text) })),
  };
}
export function siteLines(s) {
  const out = [], add = (p, v) => { if (v) out.push([p, v]); }, parts = (p, a) => a.forEach((x, i) => { add(`${p}.parts.${i}.title`, x.title); add(`${p}.parts.${i}.text`, x.text); });
  add('services.title', s.services.title); add('services.intro', s.services.intro);
  s.services.items.forEach((x, i) => { add(`services.items.${i}.short`, x.short); add(`services.items.${i}.text`, x.text); x.points.forEach((p, j) => add(`services.items.${i}.points.${j}`, p)); });
  add('about.title', s.about.title); add('about.intro', s.about.intro); parts('about', s.about.parts); add('contact.title', s.contact.title); add('contact.intro', s.contact.intro);
  s.pages.forEach((p, i) => { add(`pages.${i}.title`, p.title); add(`pages.${i}.intro`, p.intro); parts(`pages.${i}`, p.parts); }); s.descriptions.forEach((d, i) => add(`descriptions.${i}.text`, d.text));
  return out;
}
export const auditSite = (s, known) => siteLines(s).map(([path, text]) => ({ path, text, why: problems(text, known) })).filter(x => x.why.length);
export function setLine(s, path, v) { const k = path.split('.'), last = k.pop(), at = k.reduce((x, y) => x?.[y], s); if (at && typeof at[last] === 'string') at[last] = v; }
// A line that failed twice goes away, or gets the plain wording when its place can't be empty.
export function dropLines(s, paths, safe) {
  for (const p of paths) setLine(s, p, /\.(points|parts)\./.test(p) ? '' : getPath(safe, p) ?? '');
  s.services.items.forEach(x => { x.points = x.points.filter(Boolean); }); for (const x of [s.about, ...s.pages]) x.parts = x.parts.filter(y => y.title && y.text);
  if (!s.about.parts.length) s.about.parts = safe.about.parts;
  return s;
}

/* ---------- pages into files ---------- */
export const homeOf = r => applyEdit(r.spec, r.edit, r.brief);
export function siteContext(r, order, site, { base = '', assets = base, live = false, send = live ? '/message' : '', lang = 'en' } = {}) {
  const brief = siteBrief(r.brief, order), c = context({ brief, spec: r.spec, edit: { ...r.edit, phone: order.phone || (order.noPhone ? '' : r.edit?.phone), hideGoogle: true }, base });
  // Services they added by hand had a name but no words yet.
  c.s.services.items = c.s.services.items.map((x, i) => x.text ? x : { ...x, text: site.services.items[i]?.short || '' });
  return Object.assign(c, { assets, final: { order, site, live, send, domain: order.domain, es: !!r.es, lang } });
}
// One finished page, with the pieces that were built by hand for this site.
export const drawPage = (r, c, page, fails) => applyMade(renderPage(c, page), page, r.made, c, NOTE(c), fails);
// What search engines ask for on a site that has its own address.
export function rootFiles(r, order) {
  const pages = ['Home', ...order.pages];
  return !order.domain ? {} : { 'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: https://${order.domain}/sitemap.xml\n`,
    'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', ...(r.es ? ['es/'] : [])].flatMap(l => pages.map(p => `<url><loc>https://${esc(order.domain)}/${l}${p === 'Home' ? '' : pageSlug(p) + '/'}</loc></url>`)).join('')}</urlset>\n` };
}
export const lostPage = c => renderPage(c, 'Not found', { body: `<section class="open"><div class="wrap"><div class="words"><h1>That page is not here</h1><p class="lead">It may have moved. Start again from the home page.</p><div class="acts"><a class="btn" href="${c.base}/">Go to the home page</a></div></div></div></section>` });
export function siteFiles(r, order, site, opts = {}) {
  const c = siteContext(r, order, site, opts), out = {};
  for (const p of c.brief.pages) out[p === 'Home' ? 'index.html' : `${pageSlug(p)}/index.html`] = drawPage(r, c, p, opts.fails);
  out['404.html'] = lostPage(c);
  if (r.es) { const e = siteContext(r, order, site, { ...opts, lang: 'es' }); for (const p of c.brief.pages) out[p === 'Home' ? 'es/index.html' : `es/${pageSlug(p)}/index.html`] = toSpanish(drawPage(r, e, p), r.es, c.base, order.domain); }
  Object.assign(out, rootFiles(r, order));
  return out;
}

/* ---------- the last look before anyone sees it ---------- */
// Returns what is broken (we fix it) and what is still open (the customer decides).
export function inspect(r, order, files, base = '') {
  const broken = [], open = [...order.left], titles = new Map(), pages = Object.entries(files).filter(([f]) => f.endsWith('.html')), at = f => f === 'index.html' ? `${base}/` : `${base}/${f.replace(/index\.html$/, '')}`;
  const ids = Object.fromEntries(pages.map(([f, h]) => [at(f), new Set([...h.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))]));
  for (const [f, h] of pages) {
    const n = (h.match(/<h1[\s>]/g) || []).length; if (n !== 1) broken.push(`${f}: ${n} main headings`);
    const t = /<title>([^<]*)/.exec(h)?.[1]; if (f.startsWith('es/')) ; else if (titles.has(t)) broken.push(`${f}: same title as ${titles.get(t)}`); if (!f.startsWith('es/')) titles.set(t, f);
    if (/undefined|\[object|\bNaN\b|lorem ipsum/i.test(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ''))) broken.push(`${f}: stray code in the text`);
    if (/preview by ClickCreateGrow|data-text=|data-photo=/i.test(h)) broken.push(`${f}: preview parts left in`);
    for (const [, to] of h.matchAll(/<a[^>]*\shref="([^"]*)"/g)) { if (/^(tel:|mailto:|https:)/.test(to)) continue; const [p, id] = to.split('#'), page = p ? (p.endsWith('/') ? p : p + '/') : at(f); if (!ids[page]) broken.push(`${f}: link to ${to} goes nowhere`); else if (id && !ids[page].has(id)) broken.push(`${f}: link to ${to} has no such spot`); }
  }
  const stock = new Set(pages.flatMap(([, h]) => [...h.matchAll(/_a\/stock\/([\w-]+?)(?:-s)?\.webp/g)].map(m => m[1]))).size; if (stock) open.push(`${stock} photos are free stock photos. Ask for their own.`);
  if (!r.brief.phone && !order.phone && !r.edit?.phone) open.push('No phone number on the site.');
  if (!order.hours.length) open.push('No opening hours.'); if (!order.email) open.push('No email to send form messages to.'); if (!order.domain) open.push('No domain yet.');
  return { broken: [...new Set(broken)], open };
}
