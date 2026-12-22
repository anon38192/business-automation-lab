import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, apply } from '../src/booking.mjs';

function propose(state, options = {}) {
  apply(state, { type: 'propose', id: state.days[0].id, discount: 10, count: 2, ...options });
}

test('synthetic reactivation respects consent and age', () => {
  const state = initial();
  assert.ok(state.clients.some(client => client.eligible));
  for (const client of state.clients) {
    assert.equal(client.eligible, client.consent && client.inactiveDays >= 60);
    assert.equal(Boolean(client.text), client.eligible);
    assert.match(client.name, /^Клиент /);
    assert.ok(!client.text.includes('пример'));
  }
  assert.doesNotThrow(() => JSON.stringify(state));
});

test('offer preview approval and first N bookings', () => {
  const state = initial();
  const day = state.days[0];
  propose(state);
  assert.equal(state.offer.remaining, 2);
  assert.equal(state.offer.approved, false);
  apply(state, { type: 'book', id: day.id });
  assert.equal(day.booked, 2);
  assert.ok(state.log[0].text.includes('без скидки'));
  apply(state, { type: 'approve' });
  apply(state, { type: 'book', id: day.id });
  apply(state, { type: 'book', id: day.id });
  assert.equal(state.offer.remaining, 0);
  assert.equal(day.booked, 4);
  assert.ok(state.log[0].text.includes('скидк'));
  apply(state, { type: 'book', id: day.id });
  assert.equal(day.booked, 5);
  assert.ok(state.log[0].text.includes('без скидки'));
});

test('invalid offers cannot alter state or replace an active offer', () => {
  const invalid = [
    { discount: 20, count: 1 },
    { discount: 10, count: 4 },
    { discount: 10, count: 0 },
    { discount: 10, count: 1.5 }
  ];
  for (const options of invalid) {
    const state = initial();
    propose(state, options);
    assert.equal(state.offer, null);
    assert.equal(state.log[0].kind, 'warn');
  }
  const state = initial();
  propose(state, { count: 1 });
  const id = state.offer.id;
  propose(state, { id: state.days[1].id });
  assert.equal(state.offer.id, id);
});

test('capacity, non-underbooked days and stale approval are guarded', () => {
  const state = initial();
  const day = state.days[0];
  propose(state);
  apply(state, { type: 'approve', offerId: 'stale' });
  assert.equal(state.offer.approved, false);
  day.booked = day.capacity;
  apply(state, { type: 'approve' });
  assert.equal(state.offer.approved, false);
  apply(state, { type: 'book', id: day.id });
  assert.equal(day.booked, day.capacity);
  assert.equal(state.log[0].kind, 'warn');
  const other = initial();
  propose(other, { id: other.days[2].id });
  assert.equal(other.offer, null);
});

test('restart via JSON preserves approved offer and booking counters', () => {
  const state = initial();
  propose(state, { discount: 15, count: 1 });
  apply(state, { type: 'approve' });
  const restored = JSON.parse(JSON.stringify(state));
  apply(restored, { type: 'book', id: state.days[0].id });
  assert.equal(restored.offer.remaining, 0);
  assert.equal(restored.days[0].booked, 2);
});

test('stale version cannot approve a replacement; other dates do not use discount', () => {
  const state = initial();
  const id = state.days[0].id;
  propose(state, { count: 1 });
  const oldVersion = state.offer.version;
  apply(state, { type: 'approve', version: oldVersion });
  apply(state, { type: 'book', id: state.days[1].id });
  assert.equal(state.offer.remaining, 1);
  apply(state, { type: 'book', id });
  propose(state, { count: 1 });
  assert.notEqual(state.offer.version, oldVersion);
  apply(state, { type: 'approve', version: oldVersion });
  assert.equal(state.offer.approved, false);
  apply(state, { type: 'approve', version: state.offer.version });
  assert.equal(state.offer.approved, true);
});

test('free places and unknown actions are validated', () => {
  const state = initial();
  state.days[0].capacity = 2;
  state.days[0].booked = 0;
  propose(state, { count: 3 });
  assert.equal(state.offer, null);
  apply(state, { type: 'book', id: 'missing' });
  assert.equal(state.log[0].kind, 'warn');
  apply(state, { type: 'not-supported' });
  assert.equal(state.log[0].kind, 'warn');
});

test('unapproved drafts including stale drafts can be discarded', () => {
  const state = initial();
  propose(state);
  state.days[0].booked = state.days[0].capacity;
  apply(state, { type: 'discard' });
  assert.equal(state.offer, null);
  assert.equal(state.log[0].kind, 'ok');
  propose(state, { id: state.days[1].id });
  assert.equal(state.offer.id, state.days[1].id);
});

test('approved offer cannot be discarded', () => {
  const state = initial();
  propose(state);
  apply(state, { type: 'approve' });
  apply(state, { type: 'discard' });
  assert.equal(state.offer.approved, true);
  assert.equal(state.log[0].kind, 'warn');
});

test('offer text uses natural Russian number agreement', () => {
  const examples = [[1, 'на первую запись'], [2, 'на первые 2 записи'], [3, 'на первые 3 записи']];
  for (const [count, phrase] of examples) {
    const state = initial();
    propose(state, { count });
    assert.ok(state.offer.text.includes(`Скидка 10% ${phrase}`));
  }
});
