// Compares prices.js with the list on our pricing page, and with Stripe when there is a key. Says in plain words what does not match.
import { ITEMS } from './prices.js';
import { stripeOn, priceId } from './stripe.js';

// The pricing page keeps its list as {k:'web',...,n:200,u:'mo',soon:1,...}, one block per service, with extra pages in the website's note.
export function compareSite(html) {
  const list = /const SV=\[([\s\S]*?)\n const P=/.exec(html)?.[1]; if (!list) return ['The price list on the pricing page was not found.'];
  const at = Object.fromEntries([...list.matchAll(/\{k:'(\w+)'([\s\S]*?)(?=\{k:'|$)/g)].map(([, k, x]) => [k, { usd: +/[,{]n:(\d+)/.exec(x)?.[1], every: /[,{]u:'mo'/.test(x) ? 'month' : '', soon: /[,{]soon:1/.test(x), text: x }])), bad = [];
  for (const x of ITEMS.filter(x => x.usd)) {
    if (x.key === 'page') { const all = [...html.matchAll(/(?:[Ee]xtra pages?[^$<]{0,40}|more pages\? They are )\$(\d+) each/g)].map(m => +m[1]); if (!all.length || all.some(n => n !== x.usd)) bad.push(`Extra page: we charge $${x.usd}, the site says ${[...new Set(all)].map(n => '$' + n).join(' and ') || 'nothing'}.`); continue; }
    if (x.group) { if (!new RegExp(`(?<!\\d)${x.usd}(?!\\d)`).test(at[x.group]?.text || '')) bad.push(`${x.name}: we charge $${x.usd}, the site does not say that.`); continue; }
    const s = at[x.key]; if (!s) { bad.push(`${x.name} is not on the pricing page.`); continue; }
    if (s.usd !== x.usd || s.every !== (x.every || '')) bad.push(`${x.name}: we charge $${x.usd} ${x.every ? 'a month' : 'one time'}, the site says $${s.usd} ${s.every ? 'a month' : 'one time'}.`);
    if (s.soon && !x.off) bad.push(`${x.name} is for sale on the buy page but marked coming soon on the site.`);
  }
  return bad;
}
export async function compareStripe(env) {
  if (!stripeOn(env)) return null; const bad = [];
  for (const x of ITEMS.filter(x => !x.off)) await priceId(env, x.key).catch(e => bad.push(`${x.name}: ${e.message}`));
  return bad;
}
