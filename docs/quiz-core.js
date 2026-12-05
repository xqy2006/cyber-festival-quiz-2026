export const QUIZ_SIZE = 10;
export const SESSION_VERSION = 1;
export const SESSION_MAX_AGE = 24 * 60 * 60 * 1000;
export const LETTERS = ['A', 'B', 'C', 'D'];

// Rejection sampling avoids modulo bias. All sampling runs on the participant's device.
export function randomBelow(limit) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 0x100000000) throw new RangeError('Invalid random limit');
  const ceiling = Math.floor(0x100000000 / limit) * limit;
  const value = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(value); } while (value[0] >= ceiling);
  return value[0] % limit;
}

export function sampleQuestions(bank, count = QUIZ_SIZE, choose = randomBelow) {
  if (!Number.isInteger(count) || count < 1 || count > bank.length) throw new RangeError('Invalid sample size');
  const shuffled = bank.map(q => q.id);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = choose(i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, count);
}

export function newSession(bank, now = Date.now()) {
  return { version: SESSION_VERSION, ids: sampleQuestions(bank), answers: {}, current: 0, startedAt: now, finishedAt: null };
}

export function answeredCount(session) {
  return session.ids.filter(id => LETTERS.includes(session.answers[id])).length;
}

export function grade(session, bank) {
  const lookup = new Map(bank.map(q => [q.id, q]));
  return session.ids.map(id => {
    const question = lookup.get(id);
    if (!question) throw new Error('Question is missing from the bank');
    const selected = session.answers[id] || null;
    return { question, selected, correct: selected === question.answer };
  });
}

export function restoreSession(raw, bank, now = Date.now()) {
  try {
    const value = JSON.parse(raw);
    const knownIds = new Set(bank.map(q => q.id));
    if (!value || value.version !== SESSION_VERSION || !Array.isArray(value.ids) ||
        value.ids.length !== QUIZ_SIZE || new Set(value.ids).size !== QUIZ_SIZE ||
        !value.ids.every(id => Number.isInteger(id) && knownIds.has(id)) ||
        !value.answers || typeof value.answers !== 'object' || Array.isArray(value.answers) ||
        !Number.isInteger(value.current) || value.current < 0 || value.current >= QUIZ_SIZE ||
        !Number.isFinite(value.startedAt) || value.startedAt > now || now - value.startedAt > SESSION_MAX_AGE ||
        Object.entries(value.answers).some(([id, answer]) => !value.ids.includes(Number(id)) || !LETTERS.includes(answer)) ||
        (value.finishedAt !== null && (!Number.isFinite(value.finishedAt) || value.finishedAt < value.startedAt ||
          value.finishedAt > now || answeredCount(value) !== QUIZ_SIZE))) return null;
    return value;
  } catch { return null; }
}
