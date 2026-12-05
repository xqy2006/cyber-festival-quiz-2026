import { QUESTIONS } from './questions.js';
import { QUIZ_SIZE, LETTERS, newSession, answeredCount, grade, restoreSession } from './quiz-core.js';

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
    if (!storageWarned) { notify('当前浏览器无法保存进度，请保持页面打开直到交卷。'); storageWarned = true; }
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
  main.innerHTML = `
    <section class="hero" aria-labelledby="welcome-title">
      <div class="hero-copy">
        <p class="eyebrow">2026 CULTURE FESTIVAL</p>
        <h1 id="welcome-title" tabindex="-1">你的网安知识，<br>能拿<em>几分？</em></h1>
        <p class="hero-description">从一条陌生短信，到一次公共 Wi-Fi 连接。<br>用 10 道小题，测测你的日常安全感。</p>
        <div class="pill-row"><span class="pill">随机抽题</span><span class="pill">单选作答</span><span class="pill">提交即见成绩</span></div>
        <div class="home-actions"><button class="button primary" id="start">${session ? session.finishedAt ? '查看本次成绩' : '继续我的挑战' : '开始挑战'}<span class="arrow" aria-hidden="true">↗</span></button>
        ${session ? '<button class="quiet" id="fresh">重新抽取 10 题</button>' : ''}</div>
        <p class="privacy">无需登录 · 不收集姓名和手机号<br>答题记录仅保存在当前设备</p>
        ${session && !session.finishedAt ? `<p class="resume-note">上次已完成 ${answeredCount(session)} / 10 题，可以接着答。</p>` : ''}
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="art-tag">安全感，自己答出来。</span>
        <svg class="shield-art" viewBox="0 0 200 230" fill="none"><path d="M100 17 173 45v62c0 48-35 82-73 104-38-22-73-56-73-104V45Z" fill="#173e3d"/><path d="m100 34 58 23v51c0 38-27 65-58 85-31-20-58-47-58-85V57Z" stroke="#c5f0d8" stroke-width="1.5"/><path d="m70 108 22 22 43-50" stroke="#c5f0d8" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/><path d="m159 162 18 6-16 10-1 18-13-12-18 5 7-17-10-16 19 2 12-14Z" fill="#ee724e" stroke="#173e3d" stroke-width="2"/></svg>
        <span class="art-label">A LITTLE KNOWLEDGE.<br>A SAFER EVERYDAY.</span><span class="art-star">✳</span>
      </div>
    </section>
    <section class="overview" aria-label="挑战规则"><div><strong>100<small>道题库</small></strong><p>覆盖校园网安常识</p></div><div><strong>10<small>道随机题</small></strong><p>每次开启，全新抽取</p></div><div><strong>10<small>分满分</small></strong><p>答对一题，获得 1 分</p></div></section>
    <section class="topics" aria-label="题目范围"><p>这次会遇到什么</p><div class="topic-list">${[...new Set(QUESTIONS.map(q => q.category))].map(topic => `<span>${escape(topic)}</span>`).join('')}</div></section>`;
  document.querySelector('#start').addEventListener('click', () => {
    if (!session) start();
    else if (session.finishedAt) { renderResult(); topFocus(); }
    else { renderQuiz(); topFocus('#question-title'); }
  });
  document.querySelector('#fresh')?.addEventListener('click', () => {
    if (session.finishedAt || window.confirm('重新抽题会清除本轮答题进度，确定开始新一轮吗？')) start();
  });
}

function renderQuiz(error = '') {
  const question = lookup.get(session.ids[session.current]);
  const selected = session.answers[question.id];
  document.title = `第 ${session.current + 1} / 10 题 · 网安知识挑战`;
  main.innerHTML = `<section class="quiz-wrap" aria-label="答题区">
    <div class="quiz-top"><button class="back-button" id="back-home">← 首页</button><p class="answered-label">已完成 <strong id="answered">${answeredCount(session)}</strong> / 10</p></div>
    <div class="progress-track" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${answeredCount(session)}"><div class="progress-fill" style="width:${answeredCount(session) * 10}%"></div></div>
    ${error ? `<p class="error-message" role="alert">${escape(error)}</p>` : ''}
    <article class="question-card"><div class="question-meta"><span class="question-index"><strong>${String(session.current + 1).padStart(2, '0')}</strong> / 10</span><span class="question-category">${escape(question.category)}</span></div>
      <h1 class="question-text" id="question-title" tabindex="-1">${escape(question.content)}</h1>
      <fieldset class="choices"><legend class="sr-only">请选择一个答案，每题 1 分</legend>${LETTERS.map(letter => `<label class="option"><input type="radio" name="answer" value="${letter}" ${selected === letter ? 'checked' : ''}><span class="option-face"><span class="option-letter" aria-hidden="true">${letter}</span><span class="option-copy"><span class="sr-only">${letter}：</span>${escape(question.options[letter])}</span></span></label>`).join('')}</fieldset>
      <p class="question-note">单选题 · 每题 1 分 · 交卷前可以修改答案</p>
    </article>
    <nav class="quiz-nav" aria-label="题目翻页"><button id="previous" class="button secondary" ${session.current === 0 ? 'disabled' : ''}>← 上一题</button><button id="next" class="button primary">${session.current === QUIZ_SIZE - 1 ? '提交答卷' : '下一题 →'}</button></nav>
    <details class="question-map"><summary>答题卡 · 点击题号快速跳转</summary><div class="map-buttons">${session.ids.map((id, index) => `<button class="map-button ${session.answers[id] ? 'done' : ''} ${index === session.current ? 'current' : ''}" data-index="${index}" aria-label="第${index + 1}题，${session.answers[id] ? '已答' : '未答'}" ${index === session.current ? 'aria-current="step"' : ''}>${index + 1}</button>`).join('')}</div><p class="map-help">浅绿色表示已作答，深色边框表示当前题目。</p></details>
  </section>`;
  document.querySelector('#back-home').addEventListener('click', () => { renderHome(); topFocus(); });
  main.querySelectorAll('input[name="answer"]').forEach(input => input.addEventListener('change', () => {
    session.answers[question.id] = input.value;
    save();
    const done = answeredCount(session);
    document.querySelector('#answered').textContent = done;
    main.querySelector('[role="progressbar"]').setAttribute('aria-valuenow', done);
    main.querySelector('.progress-fill').style.width = `${done * 10}%`;
    const current = main.querySelector('.map-button.current');
    current.classList.add('done');
    current.setAttribute('aria-label', `第${session.current + 1}题，已答`);
    main.querySelector('.error-message')?.remove();
  }));
  document.querySelector('#previous').addEventListener('click', () => goTo(session.current - 1));
  document.querySelector('#next').addEventListener('click', () => {
    if (session.current < QUIZ_SIZE - 1) goTo(session.current + 1);
    else submit();
  });
  main.querySelectorAll('[data-index]').forEach(button => button.addEventListener('click', () => goTo(Number(button.dataset.index))));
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
    renderQuiz(`还有 ${missing.length} 题未作答，已为你定位到第一道未答题。`);
    topFocus('#question-title');
    return;
  }
  session.finishedAt = Date.now();
  save();
  renderResult();
  topFocus();
}

function durationLabel(milliseconds) {
  const seconds = Math.max(1, Math.floor(milliseconds / 1000));
  if (seconds < 60) return `${seconds}秒`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}分${seconds % 60}秒`;
  return `${Math.floor(seconds / 3600)}时${Math.floor(seconds / 60) % 60}分`;
}

function renderResult() {
  const rows = grade(session, QUESTIONS);
  const score = rows.filter(row => row.correct).length;
  const title = score === 10 ? '满分！安全感拉满。' : score >= 8 ? '很棒，防护意识在线！' : score >= 6 ? '不错，继续积累安全感。' : '每次学习，都更安全一点。';
  document.title = `${score} / 10 分 · 网安知识挑战成绩`;
  main.innerHTML = `<section class="result-wrap" aria-label="答题成绩">
    <article class="result-card"><div class="result-main"><p class="result-kicker">2026 文化节 / 网安知识挑战</p><h1 tabindex="-1">${title}</h1><div class="score-circle"><p class="score-value">${score}<small>/ 10</small></p><span class="score-label">本轮成绩</span></div><p class="result-description">10 道随机题，已全部完成。<br>请向现场工作人员出示本页成绩。</p><p class="result-time">完成时间：${escape(new Date(session.finishedAt).toLocaleString('zh-CN', { hour12: false }))}</p></div>
    <div class="result-stats"><div><strong>${score}</strong><span>答对题数</span></div><div><strong>${QUIZ_SIZE - score}</strong><span>答错题数</span></div><div><strong>${durationLabel(session.finishedAt - session.startedAt)}</strong><span>本轮用时</span></div></div></article>
    <div class="result-actions"><button id="review-button" class="button primary">查看正确答案 ↓</button><button id="retry" class="button secondary">再挑战一次 ↗</button></div><p class="result-tip">可以截图保存成绩。再次挑战会重新抽取 10 道题。</p>
    <section class="review" id="review" aria-labelledby="review-title"><div class="review-heading"><h2 id="review-title" tabindex="-1">回顾这一轮</h2><p>点击题目，展开选项与答案</p></div>
    ${rows.map(({ question, selected, correct }, index) => `<details class="review-item" ${correct ? '' : 'open'}><summary><span class="review-status ${correct ? '' : 'wrong'}">${correct ? '答对' : '答错'}</span><span>${index + 1}. ${escape(question.content)}</span></summary><div class="review-body"><p class="review-answer">你的答案：${selected}　·　正确答案：${question.answer}</p><ul class="review-options">${LETTERS.map(letter => `<li class="${letter === question.answer ? 'correct' : letter === selected ? 'incorrect' : ''}">${letter}. ${escape(question.options[letter])}${letter === question.answer ? '<span class="answer-tag">✓ 正确答案</span>' : letter === selected ? '<span class="answer-tag wrong">你的选择</span>' : ''}</li>`).join('')}</ul></div></details>`).join('')}
    </section><div class="result-actions"><button id="result-home" class="button secondary">返回首页</button></div>
  </section>`;
  document.querySelector('#review-button').addEventListener('click', () => {
    document.querySelector('#review').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
    document.querySelector('#review-title').focus({ preventScroll: true });
  });
  document.querySelector('#retry').addEventListener('click', start);
  document.querySelector('#result-home').addEventListener('click', () => { renderHome(); topFocus(); });
}

try {
  if (QUESTIONS.length !== 100 || lookup.size !== 100) throw new Error('Question bank is incomplete');
  try { session = restoreSession(localStorage.getItem(STORAGE_KEY), QUESTIONS); } catch { /* Private browsing may restrict storage. */ }
  if (session?.finishedAt) renderResult();
  else if (session) renderQuiz();
  else renderHome();
} catch (error) {
  main.innerHTML = '<section class="fatal"><h1>题库暂时没有准备好</h1><p>请刷新页面后重试。</p><a class="button primary" href="./">重新加载</a></section>';
  console.error(error);
}
