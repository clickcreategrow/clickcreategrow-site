// Every price we charge, in one place. The preview, the buy page, our emails and Stripe all read this list.
// To change a price: change the number here and in the list on the site's pricing page (SV in index.html), then run `node test/prices.mjs`.
// Stripe gets the new price by itself at the next checkout. People already paying keep the price they signed up at.
// Keys match the pricing page. every: 'month' repeats, and starts the day their site goes live. Anything else is charged once, at checkout.
// off: shown, but nobody can be charged for it yet. id: its product in Stripe, when that is not the key ('web' there is the old plan, which charged at checkout).
export const ITEMS = [
  { key: 'build', name: 'Your website', usd: 600, line: 'Every page your business needs, designed and built for you.' },
  { key: 'web', id: 'plan', name: 'Website plan', usd: 200, every: 'month', line: 'Web address, hosting, edits, fixes and a monthly report.' },
  { key: 'logo', name: 'Logo design', usd: 100, pick: true, line: 'A clean logo made for your business, with every file you need.' },
  { key: 'mct', name: 'Missed-call text back', usd: 70, every: 'month', pick: true, off: 'Coming soon', line: 'When you can’t pick up, the caller gets a text from you.' },
  { key: 'lead', name: 'Lead finder', usd: 200, every: 'month', pick: true, off: 'Coming soon', line: 'We find businesses that fit what you sell and email them for you.' },
// One size per order: picking another size replaces it. Off until Jordan is registered for Florida sales tax.
  ...[[100, 59], [300, 75], [500, 89]].map(([n, usd]) => ({ key: `cards${n}`, group: 'cards', name: `${n} business cards`, usd, pick: true, off: 'Coming soon', line: 'They match your site, shipping included.' })),
];
// What a customer pays to keep the site itself after they cancel. Shown before they pay, and in the Terms.
export const BUYOUT = 600;
export const item = key => ITEMS.find(x => x.key === key);
export const usd = key => item(key).usd;
export const dollars = n => `$${n.toLocaleString('en-US')}`;
export const sellable = x => !!(x?.pick && !x.off && x.usd > 0);
export const priceText = x => !x.usd ? 'Price soon' : `${dollars(x.usd)} ${x.every ? 'a month' : 'one time'}`;

export const OWNS = `Your web address, logo, photos and text are always yours. The website itself comes with the plan. To keep it after you cancel, you can buy it for ${dollars(BUYOUT)}.`;
// What they agree to before they pay: in the box they tick, and again beside Stripe's own button. The Terms say the same.
// c.run: only the monthly plan, for someone whose own site is fine. Nothing to build, so it starts the day they pay.
export const agreeText = c => c.run ? `Charge my card or bank account ${dollars(c.monthly)} every month, starting today, until I cancel.` : `Save my card or bank account and charge it ${dollars(c.monthly)} every month, starting the day my website goes live, until I cancel.`;
export const RUN_OWNS = 'Your website, web address, logo, photos and text are always yours.';
export const termsText = c => c.run ? `You agree that we charge your card or bank account ${dollars(c.monthly)} every month, starting today, until you cancel. To cancel, reply to any of our emails. ${RUN_OWNS}` : `You agree that we save your card or bank account and charge it ${dollars(c.monthly)} every month, starting the day your website goes live, until you cancel. To cancel, reply to any of our emails. The ${dollars(c.lines.find(l => l.key === 'build').total)} builds your site. ${OWNS}`;
// What building this site costs. We can set another price for one customer on their request page (r.price), for a rebuild or a big job.
export const MOST_PRICE = 20000, buildPrice = r => r?.price || usd('build');
// What this customer is buying. Always worked out here, from what we saved, never from numbers the browser sends.
// today: everything that is charged once. monthly: everything that repeats; none of it is charged before the site is live, except with `run`.
const bill = (keys, price, run) => {
  const lines = keys.map(key => { const x = item(key), n = key === 'build' ? price || x.usd : x.usd; return { key, qty: 1, name: x.name, usd: n, every: x.every || '', total: n }; }), add = l => l.reduce((n, x) => n + x.total, 0);
  const monthly = add(lines.filter(x => x.every));
  return { lines, today: add(lines.filter(x => !x.every)) + (run ? monthly : 0), monthly, ...(run ? { run: true } : {}) };
};
const picked = picks => ITEMS.filter(x => sellable(x) && picks.includes(x.key) && !(x.group && ITEMS.some(y => y !== x && y.group === x.group && sellable(y) && picks.lastIndexOf(y.key) > picks.lastIndexOf(x.key)))).map(x => x.key);
export const cartOf = (picks = [], price = 0, run = false) => bill([...(run ? [] : ['build']), 'web', ...picked(picks)], price, run);
// What a customer can still add later: one-time things they do not have yet. Cards can be ordered again. Monthly extras join the plan they already pay,
// which is not built, so they stay out of here until it is.
export const addable = has => ITEMS.filter(x => sellable(x) && !x.every && (x.group || !has.includes(x.key)));
export const addCart = (picks = [], has = []) => bill(picked(picks).filter(k => addable(has).some(x => x.key === k)));
// Ticking a box. One size per group.
export const pickOne = (on, x, want) => { const s = new Set(on); s.delete(x.key); if (want) { for (const k of s) if (x.group && item(k)?.group === x.group) s.delete(k); s.add(x.key); } return [...s]; };

// One of everything, for the sample emails only. Nothing here can be charged.
export const sampleCart = () => bill(['build', 'web', 'logo', 'mct', 'lead', 'cards300']);
