// The new page format on made-up businesses, with words written by hand: /test/look/<name>. No AI, no password, nothing saved. Delete the route before launch.
import pool from '../test/samples/pool.json'; import poolOld from '../test/samples/pool-old.json'; import plumber from '../test/samples/plumber.json'; import bakery from '../test/samples/bakery.json'; import barber from '../test/samples/barber.json'; import spa from '../test/samples/spa.json';
import kitchen from '../test/samples/kitchen.json'; import movers from '../test/samples/movers.json'; import detail from '../test/samples/detail.json'; import realtor from '../test/samples/realtor.json';
import { makeBrief } from './brief.js'; import { context, renderPage } from './render.js'; import { normalize } from './spec.js'; import { chooseLook } from './looks.js'; import { nearby } from './near.js'; import { ownerBox } from './pages.js';
// The second value picks which of the many looks this one shows.
// The plain version (real.js), tried on the pool sample first.
const REAL = { look: { real: 1, hero: 'form', type: 'frame', font: 'franklin', dark: false, paper: false, flip: false, order: ['services', 'gallery', 'about', 'steps', 'area', 'tips'], kits: { top: 'line', services: 'zig', about: 'side', contact: 'photo', hero: 'half' } },
  photos: { hero: 'stock:pool-4', v0: 'stock:pool-11', about: 'stock:pool-7', s0: 'stock:pool-1', s1: 'stock:pool-8', how: 'stock:pool-3' } };
const ALL = { pool: [pool, 6, REAL], 'pool-old': [poolOld, 6, null, 'pool'], plumber: [plumber, 5], bakery: [bakery, 7], barber: [barber, 2], spa: [spa, 3], kitchen: [kitchen, 3], movers: [movers, 4], detail: [detail, 2], realtor: [realtor, 6] };
export const SAMPLE_NAMES = Object.keys(ALL);
export function samplePage(name, cities, base, n) {
  const [l, at, real, seed] = ALL[name], b = makeBrief({ ...l, colors: {}, link: '', inspo: [], logo: {} }); b.near = nearby(cities, b.city); b.look = chooseLook(b, [], (seed || name) + (n ?? at)); if (real) b.look = { ...b.look, ...real.look, kits: { ...b.look.kits, ...real.look.kits } };
  const spec = normalize(l.sample, b); return renderPage(context({ brief: b, spec, edit: real ? { photos: real.photos } : {}, base, owner: true }), 'Home', { extra: ownerBox({ base, until: 'January 14', brief: b, spec, checkout: true }) });
}
