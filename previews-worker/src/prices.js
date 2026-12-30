// Every price we charge, in one place. The preview, the buy page, our emails and Stripe all read this list.
// To change a price: change the number here and in the list on the site's pricing page (SV in index.html), then run `node test/prices.mjs`.
// Stripe gets the new price by itself at the next checkout. People already paying keep the price they signed up at.
// Keys match the pricing page. every: 'month' repeats, anything else is charged once. off: shown, but nobody can be charged for it yet.
import { MAX_EXTRA } from './trades.js';
export const ITEMS = [
  { key: 'web', name: 'Your website', usd: 200, every: 'month', line: 'Built, hosted and kept up to date.' },
  { key: 'page', name: 'Extra page', usd: 30, line: 'More pages than the four in your plan.' },
  { key: 'logo', name: 'Logo design', usd: 100, pick: true, line: 'A clean logo made for your business, with every file you need.' },
  { key: 'mct', name: 'Missed-call text back', usd: 70, every: 'month', pick: true, off: 'Coming soon', line: 'When you can’t pick up, the caller gets a text from you.' },
  { key: 'lead', name: 'Lead finder', usd: 200, every: 'month', pick: true, off: 'Coming soon', line: 'We find businesses that fit what you sell and email them for you.' },
// One size per order: picking another size replaces it. Off until Jordan is registered for Florida sales tax.
  ...[[100, 59], [300, 75], [500, 89]].map(([n, usd]) => ({ key: `cards${n}`, group: 'cards', name: `${n} business cards`, usd, pick: true, off: 'Coming soon', line: 'They match your site, shipping included.' })),
];
export const item = key => ITEMS.find(x => x.key === key);
export const usd = key => item(key).usd;
export const dollars = n => `$${n.toLocaleString('en-US')}`;
export const sellable = x => !!(x?.pick && !x.off && x.usd > 0);
export const priceText = x => !x.usd ? 'Price soon' : `${dollars(x.usd)} ${x.every ? 'a month' : 'one time'}`;

// What this customer is buying. Always worked out here, from what we saved, never from numbers the browser sends.
export function cartOf(extraPages, picks = []) {
  const lines = [['web', 1], ['page', Math.min(extraPages, MAX_EXTRA)], ...ITEMS.filter(x => sellable(x) && picks.includes(x.key) && !(x.group && ITEMS.some(y => y !== x && y.group === x.group && sellable(y) && picks.lastIndexOf(y.key) > picks.lastIndexOf(x.key)))).map(x => [x.key, 1])].filter(([, n]) => n > 0).map(([key, qty]) => { const x = item(key); return { key, qty, name: x.name, usd: x.usd, every: x.every || '', total: x.usd * qty }; });
  const add = l => l.reduce((n, x) => n + x.total, 0);
  return { lines, today: add(lines), monthly: add(lines.filter(x => x.every)) };
}

// What we still need from them. Nobody is asked for a logo we already have, or for the one they are paying us to design.
export const needs = (b, cart) => { const design = cart?.lines.some(l => l.key === 'logo'); return [`your photos, your hours${design || b.logoKey ? '' : ', your logo if you have one'}`, design ? 'For your new logo, tell us the colors you like and anything you want in it. A picture of a logo you like helps.' : '']; };

// One of everything, for the sample emails only. Nothing here can be charged.
export const sampleCart = () => { const lines = [['web', 1], ['page', 2], ['logo', 1], ['mct', 1], ['lead', 1], ['cards300', 1]].map(([key, qty]) => { const x = item(key); return { key, qty, name: x.name, usd: x.usd, every: x.every || '', total: x.usd * qty }; }), add = l => l.reduce((n, x) => n + x.total, 0); return { lines, today: add(lines), monthly: add(lines.filter(x => x.every)) }; };
