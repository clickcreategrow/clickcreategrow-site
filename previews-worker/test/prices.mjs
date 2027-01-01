// node test/prices.mjs [index.html or an address]   Checks that our price list and the pricing page say the same thing.
import { readFileSync } from 'node:fs'; import { compareSite } from '../src/price-check.js';
const from = process.argv[2] || new URL('../../index.html', import.meta.url), html = /^https?:/.test(from) ? await (await fetch(from)).text() : readFileSync(from, 'utf8'), bad = compareSite(html);
console.log(bad.length ? bad.join('\n') : 'All prices match.'); process.exit(bad.length ? 1 : 0);
