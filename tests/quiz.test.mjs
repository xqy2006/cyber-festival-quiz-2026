import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../docs/questions.js';
import { sampleQuestions, newSession, grade, restoreSession, answeredCount, SESSION_MAX_AGE } from '../docs/quiz-core.js';

test('bank contains 100 complete distinct single-choice questions', () => {
  assert.equal(QUESTIONS.length, 100);
  assert.equal(new Set(QUESTIONS.map(q => q.id)).size, 100);
  assert.equal(new Set(QUESTIONS.map(q => q.content)).size, 100);
  for (const q of QUESTIONS) {
    assert.equal(Object.keys(q.options).join(''), 'ABCD');
    assert.ok('ABCD'.includes(q.answer));
    assert.ok(q.options[q.answer]);
    assert.ok(Object.values(q.options).every(text => typeof text === 'string' && text.trim()));
  }
});

test('each attempt samples exactly ten distinct questions and successive draws vary', () => {
  const attempts = new Set();
  for (let i = 0; i < 250; i++) {
    const ids = sampleQuestions(QUESTIONS);
    assert.equal(ids.length, 10);
    assert.equal(new Set(ids).size, 10);
    assert.ok(ids.every(id => QUESTIONS.some(q => q.id === id)));
    attempts.add(ids.join(','));
  }
  assert.ok(attempts.size > 240);
  assert.throws(() => sampleQuestions(QUESTIONS, 101), RangeError);
});

test('grading correctly handles perfect, mixed, wrong and missing answers', () => {
  const state = newSession(QUESTIONS);
  for (const id of state.ids) state.answers[id] = QUESTIONS.find(q => q.id === id).answer;
  assert.equal(answeredCount(state), 10);
  assert.equal(grade(state, QUESTIONS).filter(row => row.correct).length, 10);
  for (const id of state.ids.slice(0, 3)) state.answers[id] = state.answers[id] === 'A' ? 'B' : 'A';
  assert.equal(grade(state, QUESTIONS).filter(row => row.correct).length, 7);
  for (const id of state.ids) state.answers[id] = QUESTIONS.find(q => q.id === id).answer === 'A' ? 'B' : 'A';
  assert.equal(grade(state, QUESTIONS).filter(row => row.correct).length, 0);
  state.answers = {};
  assert.equal(answeredCount(state), 0);
  assert.equal(grade(state, QUESTIONS).filter(row => row.correct).length, 0);
});

test('reload restores the same question order, answers and current position', () => {
  const now = Date.now();
  const state = newSession(QUESTIONS, now);
  state.current = 4;
  state.answers[state.ids[0]] = 'B';
  assert.deepEqual(restoreSession(JSON.stringify(state), QUESTIONS, now + 500), state);
});

test('invalid, incomplete submitted, expired and unknown-bank sessions are rejected', () => {
  const now = Date.now();
  const state = newSession(QUESTIONS, now);
  const restore = value => restoreSession(JSON.stringify(value), QUESTIONS, now + 1000);
  assert.equal(restoreSession('{oops', QUESTIONS), null);
  assert.equal(restoreSession('null', QUESTIONS), null);
  assert.equal(restore({ ...state, ids: Array(10).fill(1) }), null);
  assert.equal(restore({ ...state, current: 10 }), null);
  assert.equal(restore({ ...state, ids: [999, ...state.ids.slice(1)] }), null);
  assert.equal(restore({ ...state, answers: { [state.ids[0]]: 'E' } }), null);
  assert.equal(restore({ ...state, answers: { 999: 'A' } }), null);
  assert.equal(restore({ ...state, finishedAt: now + 500 }), null);
  assert.equal(restoreSession(JSON.stringify(state), QUESTIONS, now + SESSION_MAX_AGE + 1), null);
  for (const id of state.ids) state.answers[id] = 'A';
  state.finishedAt = now + 500;
  assert.deepEqual(restore(state), state);
});
