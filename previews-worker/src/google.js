// Google business info, the way Google's rules allow it: looked up live for each visit, shown with credit and a
// link back, never saved, and never given to the AI. The only thing we keep is the place ID.
// Rules: https://developers.google.com/maps/documentation/places/web-service/policies
const api = (env, path, init = {}) => fetch((env.PLACES_BASE || 'https://places.googleapis.com') + '/v1/' + path, { ...init, signal: AbortSignal.timeout(6000), headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GOOGLE_PLACES_KEY, ...init.headers } }).then(async r => { if (!r.ok) throw new Error(`Google ${r.status}`); return r.json(); });
export const PLACE_ID = /^[A-Za-z0-9_-]{10,300}$/;

// Google's own category for a business, matched to the trades on our form, so that step can arrive filled in.
const KIND = [['bakery|cafe|coffee', 'Bakery or cafe'], ['restaurant|meal|food', 'Restaurant or food'], ['barber', 'Barber shop'], ['hair|nail', 'Hair or nail salon'], ['spa|beauty|massage|skin', 'Beauty or spa'], ['roofing', 'Roofing'], ['plumber', 'Plumbing'], ['electrician', 'Electrician'], ['contractor|painter', 'Contractor or remodeling'], ['moving', 'Moving or junk removal'], ['car_wash', 'Auto detailing'], ['car_repair', 'Auto repair'], ['dent', 'Dental'], ['gym|fitness|yoga', 'Fitness or gym'], ['physio|chiro|wellness|health', 'Health or wellness'], ['real_estate', 'Real estate'], ['pet_|veterinary', 'Pet grooming'], ['photo', 'Photography'], ['event|wedding|banquet', 'Events or DJ'], ['laundry|clean', 'Cleaning'], ['store|shop', 'Retail shop']];
const tradeOf = types => KIND.find(([re]) => (types || []).some(t => new RegExp(re).test(t)))?.[1] || '';

// Business search for the form. The session token groups the typing into one lookup for billing.
export async function searchPlaces(env, q, session) {
  const r = await api(env, 'places:autocomplete', { method: 'POST', body: JSON.stringify({ input: q.slice(0, 120), includedRegionCodes: ['us'], includeQueryPredictions: false, ...(/^[\w-]{8,64}$/.test(session || '') ? { sessionToken: session } : {}) }) });
  return (r.suggestions || []).map(s => s.placePrediction).filter(Boolean).slice(0, 5).map(p => ({ placeId: p.placeId, name: p.structuredFormat?.mainText?.text || p.text?.text || '', where: p.structuredFormat?.secondaryText?.text || '', trade: tradeOf(p.types) }));
}

const FIELDS = 'displayName,formattedAddress,nationalPhoneNumber,regularOpeningHours.weekdayDescriptions,rating,userRatingCount,reviews,photos,googleMapsUri,businessStatus';
const web = u => /^https:\/\//.test(u || '') ? u : /^\/\//.test(u || '') ? 'https:' + u : '';
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
// allow(n) answers how many photo requests are still free today.
export async function liveInfo(env, placeId, wantPhotos, allow) {
  const p = await api(env, `places/${encodeURIComponent(placeId)}`, { headers: { 'x-goog-fieldmask': FIELDS } });
  // Photos the business posted itself. Customers' photos stay off unless GOOGLE_CUSTOMER_PHOTOS is "1".
  const own = ph => norm(ph.authorAttributions?.[0]?.displayName) === norm(p.displayName?.text);
  const mine = (p.photos || []).filter(ph => ph.widthPx >= 700 && (own(ph) || env.GOOGLE_CUSTOMER_PHOTOS === '1')).sort((a, b) => own(b) - own(a)).slice(0, wantPhotos), pick = mine.length ? mine.slice(0, await allow(mine.length)) : [];
  const photos = await Promise.all(pick.map(ph => api(env, `${ph.name}/media?maxWidthPx=1600&skipHttpRedirect=true`).then(m => ({ src: web(m.photoUri), by: ph.authorAttributions?.[0]?.displayName || '', byUrl: web(ph.authorAttributions?.[0]?.uri), url: web(ph.googleMapsUri) })).catch(() => null)));
  return { url: web(p.googleMapsUri), address: p.formattedAddress || '', phone: p.nationalPhoneNumber || '', hours: p.regularOpeningHours?.weekdayDescriptions || [], rating: p.rating || 0, count: p.userRatingCount || 0,
    reviews: (p.reviews || []).slice(0, 3).map(r => ({ by: r.authorAttribution?.displayName || '', byUrl: web(r.authorAttribution?.uri), pic: web(r.authorAttribution?.photoUri), stars: r.rating || 0, when: r.relativePublishTimeDescription || '', text: r.text?.text || '', url: web(r.googleMapsUri) })), photos: photos.filter(x => x?.src) };
}

// Runs in the visitor's browser: one lookup per visit, kept only in the open page. Menu links swap the page in
// place, so looking around the preview doesn't ask Google again.
function client(base, want) {
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), A = (u, t) => u ? `<a href="${E(u)}" target="_blank" rel="noopener">${t}</a>` : t;
  let data = null; const given = {};
  const stock = f => { const i = f.querySelector('img'); if (i.dataset.ss) i.srcset = i.dataset.ss; i.src = i.dataset.s; f.removeAttribute('data-g'); };
  const paint = () => {
    const figs = [...document.querySelectorAll('#site [data-g]')]; if (!data) return;
    const used = new Set(Object.values(given)); figs.filter(f => f.dataset.gi).forEach(f => { given[f.dataset.slot] = +f.dataset.gi; used.add(+f.dataset.gi); });
    figs.sort((a, b) => (b.dataset.slot === 'hero') - (a.dataset.slot === 'hero')).forEach(f => {
      const s = f.dataset.slot; if (!(s in given)) { const n = data.photos.findIndex((_, i) => !used.has(i)); if (n >= 0) { given[s] = n; used.add(n); } }
      const p = data.photos[given[s]]; if (!p) return stock(f);
      const i = f.querySelector('img'); i.removeAttribute('width'); i.removeAttribute('height'); i.onerror = () => { i.onerror = null; f.querySelector('.gc')?.remove(); stock(f); }; i.alt = 'Photo of the business from Google Maps'; i.src = p.src; f.removeAttribute('data-g');
      f.insertAdjacentHTML('beforeend', `<figcaption class="gc">${A(p.byUrl, E(p.by))} on ${A(p.url || data.url, '<span translate="no">Google Maps</span>')}</figcaption>`);
    });
    if (data.phone) document.querySelectorAll('#site [data-gphone]').forEach(a => { a.href = 'tel:+1' + data.phone.replace(/\D/g, ''); a.querySelector('span').textContent = data.phone; a.hidden = false; });
    // The rating on the first strip and the hours at the bottom, in the new page format. Both stay out when Google has none.
    if (data.rating) document.querySelectorAll('#site [data-grate]').forEach(n => { n.querySelector('b').textContent = data.rating.toFixed(1) + ' on Google'; n.querySelector('span').textContent = data.count ? 'From ' + data.count.toLocaleString('en-US') + ' ratings' : 'Google Maps'; n.hidden = false; });
    if (data.hours.length) document.querySelectorAll('#site [data-ghrs]').forEach(n => { n.querySelector('ul').innerHTML = data.hours.map(h => `<li>${E(h)}</li>`).join(''); n.hidden = false; });
    const box = document.querySelector('#site [data-google]'); if (!box || box.dataset.done || (!data.rating && !data.hours.length)) return; box.dataset.done = 1; box.hidden = false;
    box.innerHTML = `<div class="wrap"><div class="ghead"><h2>${data.rating ? `Rated ${E(data.rating.toFixed(1))} on Google` : 'Find us on Google'}</h2><p>${data.count ? `From ${E(data.count.toLocaleString('en-US'))} ratings. ` : ''}${data.url ? A(data.url, 'See us on <span translate="no">Google Maps</span>') : ''}</p></div>`
      + (data.reviews.length ? `<ul class="grev">${data.reviews.map(r => `<li><div class="gby">${r.pic ? `<img src="${E(r.pic)}" alt="" referrerpolicy="no-referrer" width="40" height="40">` : ''}<span><b>${A(r.byUrl, E(r.by))}</b><br>${E(r.stars)} out of 5, ${E(r.when)}</span></div><p>${E(r.text.length > 260 ? r.text.slice(0, 260).replace(/\s\S*$/, '') + '...' : r.text)}</p>${r.url ? A(r.url, 'Read it on Google') : ''}</li>`).join('')}</ul><p class="gnote">Google picks these reviews and orders them by relevance. We show them as they are.</p>` : '')
      + (data.hours.length ? `<div class="ghours"><div><h3>Hours</h3><ul>${data.hours.map(h => `<li>${E(h)}</li>`).join('')}</ul></div><div><h3>Address</h3><p>${A(data.url, E(data.address))}</p></div></div>` : '') + '</div>';
  };
  const slots = () => new Set([...document.querySelectorAll('#site [data-g]')].map(f => f.dataset.gi ? 'x' + f.dataset.gi : f.dataset.slot)).size;
  window.ccgGoogle = { paint, photos: () => data ? data.photos : [], load: () => fetch(base + '/google?n=' + Math.min(6, want || slots())).then(r => r.ok ? r.json() : 0).catch(() => 0).then(d => { data = d || { photos: [], reviews: [], hours: [], rating: 0 }; paint(); dispatchEvent(new Event('ccg-google')); }) };
  const go = async (url, push) => {
    try {
      const r = await fetch(url); if (!r.ok) throw 0; const d = new DOMParser().parseFromString(await r.text(), 'text/html'), site = d.querySelector('#site'); if (!site) throw 0;
      if (push) history.pushState(null, '', url); document.title = d.title; document.body.className = d.body.className; document.querySelector('#theme').textContent = d.querySelector('#theme').textContent;
      document.querySelector('#site').replaceWith(site); paint(); dispatchEvent(new Event('ccg-page')); const at = location.hash && document.getElementById(location.hash.slice(1)); at ? at.scrollIntoView() : scrollTo(0, 0);
    } catch { location.href = url; }
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('#site a[href]'); if (!a || !data || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.origin !== location.origin || !(a.pathname + '/').startsWith(base + '/') || (a.pathname === location.pathname && a.hash)) return;
    e.preventDefault(); go(a.href, true);
  });
  let at = location.pathname; addEventListener('popstate', () => { if (location.pathname !== at) go(location.href); }); addEventListener('ccg-page', () => { at = location.pathname; });
  ccgGoogle.load();
}
export const googleScript = (base, want = 0) => `<script>(${client.toString()})(${JSON.stringify(base)},${want})</script>`;
export const GOOGLE_CSS = `@media(min-width:860px){.d-sunny .hero .block>.ph.ph:has(.gc){position:absolute}}.d-crew .hero .gc{bottom:auto;top:.75rem}.gc{position:absolute;right:.5rem;bottom:.5rem;background:rgb(0 0 0/.72);color:#fff;font:400 .8rem/1.3 system-ui,sans-serif;padding:.25rem .55rem;border-radius:.3rem;max-width:calc(100% - 1rem)}.ph:has(.gc){position:relative}.hero>.ph:has(.gc){position:absolute}.d-corner .hero>.ph:has(.gc){position:relative}
.google .ghead{margin-bottom:2rem}.google h2{margin-bottom:.5rem}.google h2{font-size:clamp(2.2rem,5vw,3.6rem)}.grev{display:grid;gap:1rem}.d-studio .google,.d-crew .google{padding-top:0}.grev li{display:grid;gap:.9rem;align-content:start;background:var(--soft);border-radius:min(var(--r,.25rem),1.25rem);padding:1.6rem}.gby{display:flex;gap:.75rem;align-items:center;line-height:1.35}.gby img{width:2.5rem;height:2.5rem;border-radius:50%}.gnote{margin-top:1.5rem;color:var(--muted);font-size:1rem}.ghours{display:grid;gap:2rem 3rem;margin-top:3rem}.ghours h3{margin-bottom:.6rem}@media(min-width:860px){.grev{grid-template-columns:repeat(3,1fr)}.ghours{grid-template-columns:1fr 2fr}}`;
