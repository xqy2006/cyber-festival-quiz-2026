import { QUESTIONS } from './questions.js';
import { QUIZ_SIZE, LETTERS, newSession, grade, restoreSession } from './quiz-core.js';

const STORAGE_KEY = 'cyber-festival-2026-attempt-v1';
const main = document.querySelector('#main');
const lookup = new Map(QUESTIONS.map(q => [q.id, q]));
let session = null;
let noticeTimer;
let storageWarned = false;
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

function notify(message) {
  const notice = document.querySelector('#notice');
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 3800);
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(session)); }
  catch {
    if (!storageWarned) { notify('进度无法保存'); storageWarned = true; }
  }
}

function topFocus(selector = 'h1') {
  window.scrollTo({ top: 0, behavior: 'instant' });
  main.querySelector(selector)?.focus({ preventScroll: true });
}

function start() {
  session = newSession(QUESTIONS);
  save();
  renderQuiz();
  topFocus('#question-title');
}

function renderHome() {
  document.title = '网安知识挑战 · 2026文化节';
  main.innerHTML = '<section class="start-screen" aria-label="开始答题"><button class="button primary" id="start">开始答题</button></section>';
  document.querySelector('#start').addEventListener('click', () => {
    if (session && !session.finishedAt) { renderQuiz(); topFocus('#question-title'); }
    else start();
  });
}

function renderQuiz(error = '') {
  const question = lookup.get(session.ids[session.current]);
  const selected = session.answers[question.id];
  document.title = `第 ${session.current + 1} / 10 题 · 网安知识挑战`;
  main.innerHTML = `<section class="quiz-wrap" aria-label="答题区">
    ${error ? `<p class="error-message" role="alert">${escape(error)}</p>` : ''}
    <article class="question-card"><p class="question-index">${session.current + 1} / ${QUIZ_SIZE}</p>
      <h1 class="question-text" id="question-title" tabindex="-1">${escape(question.content)}</h1>
      <fieldset class="choices"><legend class="sr-only">选择答案</legend>${LETTERS.map(letter => `<label class="option"><input type="radio" name="answer" value="${letter}" ${selected === letter ? 'checked' : ''}><span class="option-face"><span class="option-letter" aria-hidden="true">${letter}</span><span class="option-copy"><span class="sr-only">${letter}：</span>${escape(question.options[letter])}</span></span></label>`).join('')}</fieldset>
    </article>
    <nav class="quiz-nav" aria-label="题目翻页"><button id="previous" class="button secondary" ${session.current === 0 ? 'disabled' : ''}>上一题</button><button id="next" class="button primary">${session.current === QUIZ_SIZE - 1 ? '提交答卷' : '下一题'}</button></nav>
  </section>`;
  main.querySelectorAll('input[name="answer"]').forEach(input => input.addEventListener('change', () => {
    session.answers[question.id] = input.value;
    save();
    main.querySelector('.error-message')?.remove();
  }));
  document.querySelector('#previous').addEventListener('click', () => goTo(session.current - 1));
  document.querySelector('#next').addEventListener('click', () => {
    if (session.current < QUIZ_SIZE - 1) goTo(session.current + 1);
    else submit();
  });
}

function goTo(index) {
  if (!Number.isInteger(index) || index < 0 || index >= QUIZ_SIZE) return;
  session.current = index;
  save();
  renderQuiz();
  topFocus('#question-title');
}

function submit() {
  const missing = session.ids.filter(id => !session.answers[id]);
  if (missing.length) {
    session.current = session.ids.indexOf(missing[0]);
    save();
    renderQuiz(`还有 ${missing.length} 题未答`);
    topFocus('#question-title');
    return;
  }
  session.finishedAt = Date.now();
  save();
  renderResult();
  topFocus();
}

function renderResult() {
  const score = grade(session, QUESTIONS).filter(row => row.correct).length;
  document.title = `${score} / 10 分 · 网安知识挑战成绩`;
  main.innerHTML = `<section class="result-wrap" aria-label="答题成绩">
    <h1 class="score-value" tabindex="-1">${score}<small> / ${QUIZ_SIZE} 分</small></h1>
    <button id="retry" class="button primary">重新答题</button>
  </section>`;
  document.querySelector('#retry').addEventListener('click', start);
}

try {
  if (QUESTIONS.length !== 100 || lookup.size !== 100) throw new Error('Question bank is incomplete');
  try { session = restoreSession(localStorage.getItem(STORAGE_KEY), QUESTIONS); } catch { /* Private browsing may restrict storage. */ }
  renderHome();
} catch (error) {
  main.innerHTML = '<section class="fatal"><h1>题库加载失败</h1><a class="button primary" href="./">重新加载</a></section>';
  console.error(error);
}
