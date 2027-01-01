// Turns the AI's half-written answer into finished pieces of the site, so the visitor watches it come together.
import { finishedKeys, normalize, audit } from './spec.js';
import { photoChoices } from './brief.js';
import { context, hero, facts, services, steps, tips, area, orderOf, about, gallery, contact, head, foot, themeCss } from './render.js';

export function liveParts(brief, known, opts, say, every = 120) {
  const shown = new Set(); let last = 0;
  return all => {
    if (Date.now() - last < every) return; last = Date.now();
    let k; try { k = finishedKeys(all); } catch { return; }
    const spec = normalize(k, brief), c = context({ brief, spec, live: true, ...opts }), bad = audit(spec, known).map(x => x.path.split('.')[0]);
    const part = (id, html) => say({ t: 'part', id, html });
    // A piece shows only once it is fully written and has passed the claim checks.
    const step = (id, need, words, next, send) => { if (shown.has(id) || !need.every(n => n in k) || words.some(w => bad.includes(w))) return; shown.add(id); send(); if (next) say({ t: 'status', text: next }); };
    step('look', ['tops', ...(photoChoices(brief)?.length ? ['fitting'] : []), ...(brief.colorsFrom === 'ai' ? ['brand', 'second', 'dark'] : [])], [], 'Writing your headline', () => say({ t: 'look', design: c.s.design, css: themeCss(c), top: head(c, 'Home'), foot: foot(c), order: orderOf(c), flip: !!c.s.flip }));
    step('hero', ['headline', 'intro', 'cta'], ['headline', 'intro', 'cta'], 'Writing your services', () => part('hero', hero(c)));
    step('facts', ['facts'], ['facts'], null, () => part('facts', facts(c)));
    step('services', ['services'], ['services'], 'Writing about you', () => { part('services', services(c)); say({ t: 'foot', html: foot(c) }); });
    step('about', ['about'], ['about'], 'Writing how it works', () => { part('about', about(c)); part('gallery', gallery(c)); part('area', area(c)); });
    step('steps', ['steps'], ['steps'], 'Answering common questions', () => part('steps', steps(c)));
    step('tips', ['tips'], ['tips'], 'Placing photos', () => part('tips', tips(c)));
    step('contact', ['contact'], ['contact'], brief.pages.length > 1 ? 'Finishing your other pages' : null, () => part('contact', contact(c)));
  };
}
