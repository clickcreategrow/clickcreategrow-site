// Builds finished sample sites as plain files, one folder each: node demo/sites.mjs <folder>
// Every sample business gets one; those without saved answers in test/sites show the safe wording.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'; import { dirname } from 'node:path';
import { makeBrief } from '../src/brief.js'; import { normalize } from '../src/spec.js'; import { nearby } from '../src/near.js'; import { cleanOrder, siteBrief, homeOf, normalizeSite, siteFiles, inspect, auditSite, siteKnown } from '../src/site.js';
const out = process.argv[2], pick = process.argv[3], root = new URL('..', import.meta.url).pathname, cities = JSON.parse(readFileSync(root + 'assets/cities.json')); rmSync(out, { recursive: true, force: true });
for (const f of readdirSync(root + 'test/samples')) {
  const id = f.slice(0, -5), l = JSON.parse(readFileSync(root + 'test/samples/' + f)), a = existsSync(`${root}test/sites/${f}`) ? JSON.parse(readFileSync(`${root}test/sites/${f}`)) : { order: {} };
  const brief = Object.assign(makeBrief(l), { near: nearby(cities, l.city) }); if (brief.logoKey) brief.logoKey = ''; // sample logos live in the demo only
  const r = { brief, spec: normalize(l.sample, brief), edit: { pick: pick ? +pick : a.pick || 0 } }, order = cleanOrder(a.order, brief, r.spec), home = homeOf(r), site = normalizeSite(a.site, siteBrief(brief, order), order, home);
  const files = siteFiles(r, order, site, { base: `/${id}`, assets: '' }), seen = inspect(r, order, files, `/${id}`), claims = auditSite(site, siteKnown(brief, order, r.edit));
  for (const [p, body] of Object.entries(files)) { mkdirSync(dirname(`${out}/${id}/${p}`), { recursive: true }); writeFileSync(`${out}/${id}/${p}`, body); }
  console.log(`${id} (${home.design}): ${Object.keys(files).length} files`, seen.broken.length ? 'BROKEN ' + seen.broken.join('; ') : 'ok', '| open:', seen.open.join(' '), claims.length ? '\n  CLAIMS ' + claims.map(x => `${x.path}: ${x.why}`).join('\n  ') : '');
}
cpSync(root + 'assets/fonts', out + '/_a/fonts', { recursive: true }); cpSync(root + 'assets/stock', out + '/_a/stock', { recursive: true });
