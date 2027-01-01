// Cleans the form answers into one "brief" the rest of the pipeline trusts for shape (never for content).
import { PHOTOS } from './stock-photos.js';
import { tradeFor, TRADES, SAY } from './trades.js';
import { colorsFromText } from './color.js';
import { kindOf } from './kinds.js';
import { PLACE_ID } from './google.js';
import { guideFor, chooseLook } from './looks.js';

const str = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const slugify = s => str(s, 60).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 36).replace(/-+$/, '') || 'preview';
export const pageSlug = n => ({ Home: '', 'Where we are': 'location' })[n] ?? slugify(n);

// Food is too broad for one set of photos: a burger place, a sushi bar and a Cuban kitchen share nothing. The AI chooses from everything edible we have.
const FOOD = /^(Restaurant or food|Food truck|Bakery or cafe)$/, MENU = /^(food|truck|cafe)-/;
export const photoChoices = b => b.ownOnly ? [] : b.typed ? Object.keys(PHOTOS) : FOOD.test(b.tradeKey) ? Object.keys(PHOTOS).filter(n => MENU.test(n)) : b.stock;
// Before the AI answers: photos that show a word from their own name come first, like burgers for Rico's Burgers.
const wordsFirst = (stock, more, text) => { const w = [...new Set((text.toLowerCase().match(/\p{L}{4,}/gu) || []).map(x => x.replace(/s$/, '')))], hit = n => w.some(x => PHOTOS[n][0].toLowerCase().includes(x)); const top = [...stock, ...more].filter((n, i, a) => a.indexOf(n) === i && hit(n)); return more.length && top.length ? [...top, ...stock.filter(n => !top.includes(n))] : stock; };
const KEY = /^leads\/[A-Za-z0-9-]{1,64}\/[\w.\- ]{1,160}$/;
// The free preview is the home page only. full = true keeps every page they asked for, for building the paid site.
export function makeBrief(d, { full = false } = {}) {
  const trade = str(d.trade, 60), other = str(d.tradeOther, 80), t = tradeFor(trade, other);
  const pages = ['Home', ...new Set((full && Array.isArray(d.pages) ? d.pages : []).map(p => str(p, 40)).filter(p => p && p !== 'Home'))].slice(0, 13);
  const seen = new Set(), uniq = pages.filter(p => { const s = pageSlug(p); if (seen.has(s)) return false; seen.add(s); return true; });
  const media = (Array.isArray(d.media) ? d.media : []).slice(0, 30)
    .map(m => ({ key: str(m.key, 260), type: str(m.type, 60), name: str(m.name, 120), section: str(m.section, 40), note: str(m.note, 200) }))
    .filter(m => d.mediaPermission && KEY.test(m.key) && /^(image|video)\//.test(m.type));
  const lk = str(d.logo?.file?.key, 260);
  const b = {
    id: str(d.id, 64).replace(/[^\w-]/g, ''), business: str(d.business, 80), city: str(d.city, 80), link: str(d.link, 300), placeId: PLACE_ID.test(d.placeId || '') ? d.placeId : '',
    trade: other ? other[0].toUpperCase() + other.slice(1) : SAY[trade] || trade, tradeKey: trade, about: str(d.about, 1200), cta: !str(d.phone) && /call/i.test(t.cta) ? 'Get in touch' : t.cta,
    colorChoice: str(d.colors?.choice, 40), colorText: str(d.colors?.text, 200), 
    inspo: (Array.isArray(d.inspo) ? d.inspo : []).slice(0, 5).map(x => ({ site: str(x.site, 120), like: str(x.like, 300) })).filter(x => x.site || x.like),
    // Extras they picked on the pricing page. Only for our emails: never shown on the site or given to the AI.
    addons: (Array.isArray(d.addons) ? d.addons : []).slice(0, 12).map(a => ({ key: str(a?.key, 20) === 'cards' && a.qty > 0 ? `cards${+a.qty}` : str(a?.key, 20), title: str(a?.title, 80), price: str(a?.price, 40) })).filter(a => a.title),
    media, pages: uniq, menu: uniq.includes('Menu') ? !uniq.includes('Services') : /^(Bakery|Restaurant)/.test(trade) || (!TRADES[trade] && !!kindOf(other)?.food && kindOf(other).pages[0] === 'Menu' && kindOf(other).where === 'visit'), logoChoice: str(d.logo?.choice, 40),
    // What they chose for photos: 'stock', 'own', 'google' or 'google+own'. Their own files only count if some arrived.
    ownOnly: d.photos === 'own' && media.length > 0, googlePhotos: PLACE_ID.test(d.placeId || '') && !['stock', 'own'].includes(d.photos),
    logoKey: d.mediaPermission && KEY.test(lk) && /^image\//.test(d.logo?.file?.type || '') ? lk : '',
    name: str(d.name, 80), email: str(d.email, 160), phone: String(d.phone || '').replace(/\D/g, '').length >= 10 ? str(d.phone, 30) : '', stock: wordsFirst(t.photos, FOOD.test(trade) ? Object.keys(PHOTOS).filter(n => MENU.test(n)) : [], `${d.business} ${d.about} ${other}`), typed: !TRADES[trade], items: t.items, pics: t.pics, where: t.where, near: null, logo: null, usedTops: [],
  };
  Object.assign(b, startColors(d, b)); b.askedColors = b.colorsFrom === 'asked' ? { brand: b.startColors.brand, second: b.startColors.second } : null; b.look = chooseLook(b);
  return b;
}
// Where the colors come from: 'asked' (they named some), 'ai' (their words, logo or website need a look), or 'trade' (our guide). A readable logo replaces this later.
function startColors(d, b) {
  const text = str(d.colors?.text), c = colorsFromText(text), dark = /\b(dark|black)\b/i.test(text), [brand, second, at] = guideFor(b).p[0];
  // "black and gold": the lively color leads, black becomes the background
  if (c[0] === '#1b1b1d' && c[1]) return { startColors: { brand: c[1], second: c[2] || c[0], dark: true }, colorsFrom: 'asked' };
  if (c.length) return { startColors: { brand: c[0], second: c[1] || c[0], dark: dark && c[0] !== '#1b1b1d' }, colorsFrom: 'asked' };
  return { startColors: { brand, second, dark: at === 'dark' }, colorsFrom: text || b.link || b.logoKey ? 'ai' : 'trade' };
}
export function validLead(d) {
  return !!(d && d.kind !== 'request' && str(d.business) && str(d.trade) && str(d.name) && /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(String(d.email || '').trim()) );
}
