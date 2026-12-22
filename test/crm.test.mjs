import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, apply, classify } from '../src/crm.mjs';

test('text rules classify invoices, acts, technical problems, and unknown text', () => {
  assert.equal(classify('Пришлите СЧЕТ на оплату').category, 'invoice');
  assert.equal(classify('Нужен акт за ноябрь').category, 'act');
  assert.equal(classify('Программа не открывается').category, 'technical');
  assert.equal(classify('Поговорим завтра').category, 'unknown');
  assert.equal(classify('Контакт изменился').category, 'unknown');
});

test('unknown request goes to manual queue and event keys appear in all logs', () => {
  const state = initial();
  assert.equal(state.events.find(event => event.id === 'new').key, 'event-101');
  apply(state, { type: 'process', id: 'unknown' });
  assert.equal(state.tasks[0].department, 'Ручной разбор');
  assert.equal(state.log[0].kind, 'warn');
  for (const id of ['new', 'repeat', 'update', 'other', 'failure']) {
    apply(state, { type: 'process', id });
    assert.ok(state.log[0].text.includes(state.events.find(event => event.id === id).key));
  }
  assert.match(state.log[0].text, /в тестовой CRM/);
  apply(state, { type: 'retry', id: 'failure' });
  assert.match(state.log[0].text, /event-301/);
});

test('new, replay, follow-up, and independent request remain distinct', () => {
  const s = initial();
  apply(s, { type: 'process', id: 'new' });
  assert.equal(s.tasks[0].id, 17);
  assert.equal(s.tasks[0].department, 'Бухгалтерия');
  apply(s, { type: 'process', id: 'repeat' });
  assert.equal(s.tasks.length, 1);
  assert.equal(s.log[0].kind, 'warn');
  apply(s, { type: 'process', id: 'update' });
  assert.equal(s.tasks[0].updates.length, 1);
  apply(s, { type: 'process', id: 'other' });
  assert.equal(s.tasks.length, 2);
  assert.notEqual(s.tasks[1].department, s.tasks[0].department);
});

test('failed write leaves no task and retry survives JSON persistence', () => {
  let s = initial();
  apply(s, { type: 'process', id: 'failure' });
  assert.equal(s.tasks.length, 0);
  assert.deepEqual(s.pending, ['failure']);
  assert.equal(s.log[0].kind, 'error');
  s = JSON.parse(JSON.stringify(s));
  apply(s, { type: 'retry', id: 'failure' });
  assert.equal(s.tasks.length, 1);
  assert.deepEqual(s.pending, []);
  apply(s, { type: 'retry', id: 'failure' });
  assert.equal(s.tasks.length, 1);
  assert.equal(s.log[0].kind, 'warn');
});

test('any scenario order preserves linked request and dedupe', () => {
  const s = initial();
  for (const id of ['update', 'other', 'repeat', 'new', 'update']) {
    apply(s, { type: 'process', id });
  }
  assert.equal(s.tasks.length, 2);
  assert.equal(s.tasks.find(task => task.department === 'Бухгалтерия').updates.length, 1);
  assert.equal(new Set(s.processed).size, s.processed.length);
});

test('bad actions cannot change state or bypass failed write', () => {
  const s = initial();
  for (const a of [null, {}, { type: 'delete', id: 'new'}, { type: 'process', id: 'missing'}, { type: 'retry', id: 'new'}]) {
    const before = JSON.stringify(s);
    assert.throws(() => apply(s, a), Error);
    assert.equal(JSON.stringify(s), before);
  }
  apply(s, { type: 'process', id: 'failure' });
  apply(s, { type: 'process', id: 'failure' });
  assert.equal(s.tasks.length, 0);
  assert.deepEqual(s.pending, ['failure']);
});
