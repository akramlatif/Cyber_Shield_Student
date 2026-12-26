import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPassword } from '../src/lib/strength.ts';
import { lookupPassword } from '../src/lib/breach.ts';
import { practice, practiceSet, grade } from '../src/lib/quiz.ts';

test('short and common examples cannot receive a strong rating', () => {
  for (const sample of ['Ab1!', 'password123456!A', 'aaaaaaaaaaaaaaa']) {
    assert.ok(checkPassword(sample).score < 2);
  }
});

test('password lookup shares only a prefix and refuses incomplete responses', async t => {
  const input = 'Example for an offline unit test';
  const call = t.mock.method(globalThis, 'fetch', async url => {
    assert.match(url, /^https:\/\/api\.pwnedpasswords\.com\/range\/[0-9A-F]{5}$/);
    return new Response('unavailable', { status: 503 });
  });
  await assert.rejects(lookupPassword(input));
  call.mock.mockImplementation(async () => new Response('malformed'));
  await assert.rejects(lookupPassword(input));
  const hash = Buffer.from(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(input))).toString('hex');
  call.mock.mockImplementation(async () => new Response(hash.slice(5) + ':2\r\n'));
  assert.equal((await lookupPassword(input)).breached, true);
  call.mock.mockImplementation(async () => new Response(hash.slice(5) + ':0\r\n'));
  assert.equal((await lookupPassword(input)).breached, false);
});

test('practice hides solutions and grades in the requested order', () => {
  const items = practiceSet('', 5);
  assert.equal(items.length, 5);
  assert.ok(items.every(q => !('correctIndex' in q) && !('explanation' in q)));
  const answers = items.reverse().map(({ _id }) => ({
    questionId: _id, selectedIndex: practice.find(q => q._id === _id).correctIndex,
  }));
  const result = grade(answers, practice);
  assert.equal(result.percentage, 100);
  assert.deepEqual(result.answers.map(a => a.questionId), answers.map(a => a.questionId));
});

test('duplicate questions, unknown IDs and invalid option indices fail validation', () => {
  const entry = { questionId: practice[0]._id, selectedIndex: 0 };
  for (const answers of [[], [entry, entry], [{ ...entry, questionId: 'unknown' }],
      [{ ...entry, selectedIndex: -1 }], [{ ...entry, selectedIndex: 100 }]]) {
    assert.equal(grade(answers, practice), null);
  }
});
