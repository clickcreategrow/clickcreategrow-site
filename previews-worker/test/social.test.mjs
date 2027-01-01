// Social pages and the questions on the form after paying.
import test from 'node:test';
import assert from 'node:assert/strict';
import { socialLink, socials, foundSocial, splitLinks } from '../src/social.js';
import { answers, cleanAnswers, setupPage } from '../src/setup.js';
import { setup, build } from './changes.test.mjs';

test('a name or a link becomes the right page, or nothing at all', () => {
  for (const x of ['@joes.pizza', 'joes.pizza', 'instagram.com/joes.pizza', 'https://www.instagram.com/joes.pizza/?igsh=abc']) assert.match(socialLink(x, 'instagram'), /^https:\/\/(www\.)?instagram\.com\/joes\.pizza\/?$/, x);
  for (const [x, k] of [['joes pizza', 'instagram'], ["Joe's Pizza Miami", 'facebook'], ['instagram.com', 'instagram'], ['https://evil.example/instagram', 'instagram'], ['javascript:alert(1)', ''], ['instagram.com/joe', 'facebook'], ['https://a:b@facebook.com/joe', 'facebook']]) assert.equal(socialLink(x, k), '', x);
  assert.match(socialLink('https://www.facebook.com/profile.php?id=1234&mibextid=x', 'facebook'), /profile\.php\?id=1234$/);
  const s = socials({ social_ig: '@joe.co', social_fb: 'Joe Co', social_more: 'tiktok.com/@joe\nhttps://instagram.com/joe.co\nhttps://joesblog.com/news' });
  assert.deepEqual(s.links.map(l => l.label), ['Instagram', 'TikTok', 'joesblog.com']); assert.equal(s.unclear[0].label, 'Facebook'); assert.equal(splitLinks(s.links).rest.length, 1);
  assert.equal(foundSocial('instagram', 'Show this post instagram.com/p/abc123'), ''); assert.equal(foundSocial('instagram', 'add my Instagram @joe.co.'), '@joe.co');
});
test('the form never asks for what they already told us, and asks what a change still needs', () => {
  const s = setup('plumber', ''), c = { lines: [{ key: 'web' }], monthly: 200 }, had = { v: {}, files: [], list: '', pages: [], needs: [{ key: 'need_1', q: 'Which post?', about: 'show <b>my</b> post' }, { key: 'need_2', q: "What is your grandmother's story?", about: 'her story', instead: 'story' }], asked: 'Put my facebook.com/marlinmiami on there' };
  assert.equal(answers(s.brief, c, had).social_fb, 'facebook.com/marlinmiami'); assert.equal(cleanAnswers(s.brief, c, { need_1: 'a', need_2: 'b', need_3: 'c' }, had).need_1, 'a'); assert.ok(!('need_3' in cleanAnswers(s.brief, c, { need_3: 'c' }, had)));
  const h = setupPage({ base: '/p/x', brief: s.brief, cart: c, setup: had }).html; assert.match(h, /grandmother/); assert.ok(!/How did your business start|<b>my/.test(h)); assert.equal(h.split('<textarea id="s_story"').length, 2);
});
test('icons are on every page only when there are links', () => {
  const s = setup('plumber', ''), out = { brief: s.brief, spec: structuredClone(s.spec), photos: {}, wishes: [] }; assert.ok(!/class="social"/.test(build(s, out, '').files['index.html']));
  out.spec.links = socials({ social_ig: '@marlin.co', social_more: 'yelp.com/biz/marlin' }).links; const { files, look } = build(s, out, ''); for (const [n, h] of Object.entries(files)) if (n.endsWith('index.html')) assert.equal((h.match(/class="social"/g) || []).length, 1, n); assert.deepEqual(look.broken, []);
});
