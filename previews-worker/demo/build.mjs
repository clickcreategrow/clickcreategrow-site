// Makes a folder of the sample previews that runs in any browser with no server: node demo/build.mjs <folder>
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'; import { nearby } from '../src/near.js'; import { tradeFor } from '../src/trades.js';
const out = process.argv[2]; rmSync(out, { recursive: true, force: true }); for (const d of ['files/stock', 'src']) mkdirSync(`${out}/${d}`, { recursive: true });
const root = new URL('..', import.meta.url).pathname, L = readdirSync(root + 'test/samples').map(f => [f.slice(0, -5), JSON.parse(readFileSync(root + 'test/samples/' + f))]);
for (const f of ['brief', 'check', 'color', 'designs', 'fonts', 'google', 'guides', 'icon-set', 'icons', 'live', 'looks', 'pages', 'render', 'spec', 'stock-photos', 'trades']) writeFileSync(`${out}/src/${f}.js`, readFileSync(`${root}src/${f}.js`, 'utf8').replaceAll('/_a/', '/files/')); // some hosts reserve names that start with _
const cities = JSON.parse(readFileSync(root + 'assets/cities.json'));
cpSync(root + 'assets/fonts', out + '/files/fonts', { recursive: true });
for (const [, l] of L) for (const p of [...tradeFor(l.trade, l.tradeOther).photos, ...(l.sample.fitting || [])]) for (const s of ['', '-s']) cpSync(`${root}assets/stock/${p}${s}.webp`, `${out}/files/stock/${p}${s}.webp`);
writeFileSync(out + '/samples.json', JSON.stringify(L.map(([id, l]) => ({ ...l, id, near: nearby(cities, l.city) })))); cpSync(root + 'demo/logos', out + '/files/logos', { recursive: true }); cpSync(root + 'demo/index.html', out + '/index.html'); cpSync(root + 'demo/site.html', out + '/site.html'); cpSync(root + 'demo/site.js', out + '/site.js');
