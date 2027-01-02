// What a visitor typed in a form on a finished site, read for its owner.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readMessage } from '../src/messages.js';
import { visitorMessage } from '../src/email.js';
const form = o => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.append(k, v); return f; };
test('every kind of form reads well, and bad ones are refused', () => {
  const m = readMessage(form({ for: 'Drain cleaning', name: 'Ana <b>', phone: '(305) 555-0100', msg: 'Hi\nthere', company: '', _lang: 'es' })); assert.equal(m.kind, 'message'); assert.ok(m.es); assert.deepEqual(m.rows, [['About', 'Drain cleaning'], ['Message', 'Hi\nthere']]);
  const o = readMessage(form({ item_1: '2', item_2: '0', item_3: '999', day: '2027-03-06', time: '15:30', name: 'A', phone: '3055550100', _labels: JSON.stringify({ item_1: 'Cortadito', item_3: 'Flan' }) })); assert.equal(o.kind, 'order'); assert.equal(o.rows[0][1], '2 x Cortadito\n99 x Flan'); assert.deepEqual(o.rows.slice(1), [['Day', 'Saturday, March 6, 2027'], ['Time', '3:30 PM']]);
  const c = readMessage(form({ guest_count: '40', budget: '5000', name: 'A', phone: '3055550100', _labels: JSON.stringify({ guest_count: 'How many guests' }) })); assert.deepEqual(c.rows, [['How many guests', '40'], ['Budget', '5000']]);
  assert.ok(readMessage(form({ company: 'x' })).trap); assert.equal(readMessage(form({ name: 'A', phone: '123' })).error, 'phone'); assert.equal(readMessage(form({ phone: '3055550100' })).error, 'name'); assert.equal(readMessage(form({ name: 'A', email: 'a@b.co' })).error, undefined); assert.ok(readMessage(form({ name: 'A', phone: '3055550100', msg: 'http://a http://b http://c' })).junk); assert.equal(readMessage(form({ name: 'A', phone: '3055550100', _labels: 'nope' })).error, undefined);
  const e = visitorMessage({ brief: { business: 'Marlin' } }, m, Date.UTC(2027, 0, 2, 20), ''); assert.match(e.html, /Ana &lt;b&gt;/); assert.ok(!/Ana <b>/.test(e.html)); assert.match(e.html, /tel:3055550100/); assert.match(e.text, /Spanish pages/); assert.match(e.html, /does not reach them/); assert.equal(e.subject.includes('\n'), false);
});
