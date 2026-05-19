/**
 * results.js — Quiz Results Page
 * - Auto-saves score to leaderboard (no manual step needed)
 * - Shows player's rank on the leaderboard
 * - Renders a full Review Board with filter tabs
 *
 * Concepts: let/const, JSON.parse/stringify, localStorage, sessionStorage,
 *   DOM manipulation, arrow functions, Array.map/filter/forEach/sort,
 *   template literals, switch, setInterval, addEventListener, event delegation
 */

'use strict';

const RING_CIRCUMFERENCE = 2 * Math.PI * 85; // r=85 ~534

// DOM refs
const scorePercent   = document.getElementById('scorePercent');
const scoreFraction  = document.getElementById('scoreFraction');
const scoreRingFill  = document.getElementById('scoreRingFill');
const resultPlayerGreeting = document.getElementById('resultPlayerGreeting');
const resultEmoji    = document.getElementById('resultEmoji');
const resultsTitle   = document.getElementById('resultsTitle');
const resultMessage  = document.getElementById('resultMessage');
const resTopic       = document.getElementById('resTopic');
const resDiff        = document.getElementById('resDiff');
const resTime        = document.getElementById('resTime');
const rankNumber     = document.getElementById('rankNumber');
const rankTotal      = document.getElementById('rankTotal');
const statCorrect    = document.getElementById('statCorrect');
const statWrong      = document.getElementById('statWrong');
const statSkipped    = document.getElementById('statSkipped');
const statTimeTaken  = document.getElementById('statTimeTaken');
const reviewCardsGrid = document.getElementById('reviewCardsGrid');
const autosaveNotice  = document.getElementById('autosaveNotice');
const autosaveText    = document.getElementById('autosaveText');

// ── LOAD DATA ─────────────────────────────────────────────────
const loadResults = () => {
  const raw = sessionStorage.getItem('quizResults');
  if (!raw) { window.location.href = 'index.html'; return null; }
  return JSON.parse(raw);
};

const loadSetup = () => {
  const raw = sessionStorage.getItem('quizSetup');
  if (!raw) return {};
  return JSON.parse(raw);
};

// ── VERDICT ───────────────────────────────────────────────────
const getVerdict = (pct) => {
  if (pct >= 90) return { emoji: '🏆', title: 'Outstanding!',    message: 'Perfect score territory — you are a true master!' };
  if (pct >= 75) return { emoji: '🎉', title: 'Excellent Work!', message: 'You really know your stuff. Amazing performance!' };
  if (pct >= 60) return { emoji: '👍', title: 'Well Done!',      message: 'Solid effort. A little more practice and you will ace it!' };
  if (pct >= 40) return { emoji: '📖', title: 'Keep Going!',     message: 'You passed — now push harder and beat your own record!' };
  return           { emoji: '💪', title: 'Keep Practicing!',     message: "Every attempt makes you smarter. Don't give up!" };
};

// ── AUTO-SAVE TO LEADERBOARD ──────────────────────────────────
// Score is saved automatically — no button needed
const autoSaveToLeaderboard = (results, setup) => {
  const playerName = setup.playerName || 'Anonymous';
  const { score, total, skipped, topicName, difficulty, timePerQ, timeUsed } = results;
  const percentage = Math.round((score / total) * 100);

  const entry = {
    name:       playerName,
    score,
    total,
    topicName,
    difficulty,
    timePerQ,
    timeUsed,
    skipped,
    wrong:      total - score - skipped,
    percentage,
    date:       new Date().toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric'
    }),
    timestamp:  Date.now(), // for unique identification
  };

  // Get existing leaderboard
  const raw     = localStorage.getItem('quizmasterLeaderboard');
  const board   = raw ? JSON.parse(raw) : [];

  board.push(entry);
  // Sort by percentage desc, then by score desc
  board.sort((a, b) => b.percentage - a.percentage || b.score - a.score);

  const trimmed = board.slice(0, 100); // keep top 100
  localStorage.setItem('quizmasterLeaderboard', JSON.stringify(trimmed));

  // Find rank of THIS entry (by timestamp to avoid ties confusion)
  const rank = trimmed.findIndex((e) => e.timestamp === entry.timestamp) + 1;

  console.log('%c Score auto-saved to leaderboard!', 'color:#2ecc71;font-weight:bold;');
  console.table({ Name: playerName, Score: score, Percentage: percentage + '%', Rank: rank });

  return { rank, total: trimmed.length };
};

// ── ANIMATE RING ──────────────────────────────────────────────
const animateRing = (pct) => {
  const offset = RING_CIRCUMFERENCE * (1 - pct / 100);
  let color;
  if (pct >= 75)      color = 'var(--color-success)';
  else if (pct >= 50) color = 'var(--diff-medium)';
  else                color = 'var(--color-danger)';
  scoreRingFill.style.stroke = color;
  setTimeout(() => { scoreRingFill.style.strokeDashoffset = offset; }, 200);
};

// ── NUMBER COUNT-UP ───────────────────────────────────────────
const animateNumber = (el, target, delay = 0, duration = 700) => {
  setTimeout(() => {
    let val = 0;
    const step = Math.max(1, Math.ceil(target / (duration / 16)));
    const iv   = setInterval(() => {
      val = Math.min(val + step, target);
      el.textContent = val;
      if (val >= target) clearInterval(iv);
    }, 16);
  }, delay);
};

// ── RENDER RESULTS ────────────────────────────────────────────
const renderResults = (results, setup, rankInfo) => {
  const { score, total, skipped, wrong, timeUsed, topicName, difficulty, timePerQ, breakdown } = results;
  const playerName = setup.playerName || 'Player';
  const pct        = Math.round((score / total) * 100);
  const verdict    = getVerdict(pct);

  // Greeting
  resultPlayerGreeting.textContent = 'Well done, ' + playerName + '!';

  // Ring
  scoreFraction.textContent = score + '/' + total;
  animateRing(pct);

  // Percent count-up
  let p = 0;
  const iv = setInterval(() => {
    p = Math.min(p + 2, pct);
    scorePercent.textContent = p + '%';
    if (p >= pct) clearInterval(iv);
  }, 18);

  // Verdict
  resultEmoji.textContent   = verdict.emoji;
  resultsTitle.textContent  = verdict.title;
  resultMessage.textContent = verdict.message;

  // Tags
  resTopic.textContent = topicName;
  resDiff.textContent  = difficulty;
  resTime.textContent  = timePerQ + 's/Q';

  // Rank badge
  rankNumber.textContent = '#' + rankInfo.rank;
  rankTotal.textContent  = 'of ' + rankInfo.total + ' player' + (rankInfo.total !== 1 ? 's' : '');

  // Stats
  animateNumber(statCorrect, score,   300);
  animateNumber(statWrong,   wrong,   400);
  animateNumber(statSkipped, skipped, 500);
  statTimeTaken.textContent = timeUsed + 's';

  // Review board
  buildReviewBoard(breakdown);

  // Autosave notice
  autosaveText.textContent = '🏅 Score saved! ' + playerName + ' is ranked #' + rankInfo.rank + ' on the leaderboard.';
  autosaveNotice.classList.add('saved');
};

// ── BUILD REVIEW BOARD ────────────────────────────────────────
// Each question gets a detailed card with status, user answer, correct answer
const buildReviewBoard = (breakdown) => {
  reviewCardsGrid.innerHTML = '';

  breakdown.forEach((item, idx) => {
    let status, statusClass, statusIcon;

    if (item.wasSkipped) {
      status      = 'Skipped (Time ran out)';
      statusClass = 'rc-skipped';
      statusIcon  = '⏭️';
    } else if (item.wasCorrect) {
      status      = 'Correct';
      statusClass = 'rc-correct';
      statusIcon  = '✅';
    } else {
      status      = 'Incorrect';
      statusClass = 'rc-wrong';
      statusIcon  = '❌';
    }

    const card = document.createElement('div');
    card.classList.add('review-card', statusClass);
    card.setAttribute('role', 'listitem');
    card.dataset.status = item.wasSkipped ? 'skipped' : (item.wasCorrect ? 'correct' : 'wrong');

    // User answer section
    let userAnswerHTML;
    if (item.wasSkipped) {
      userAnswerHTML = '<span class="rc-ans rc-ans-skipped">— Not answered (time expired)</span>';
    } else if (item.wasCorrect) {
      userAnswerHTML = '<span class="rc-ans rc-ans-correct">' + escapeHTML(item.userAnswer) + '</span>';
    } else {
      userAnswerHTML = '<span class="rc-ans rc-ans-wrong">' + escapeHTML(item.userAnswer) + '</span>';
    }

    card.innerHTML =
      '<div class="rc-header">' +
        '<div class="rc-num">Q' + (idx + 1) + '</div>' +
        '<div class="rc-status ' + statusClass + '-badge">' +
          '<span>' + statusIcon + '</span>' +
          '<span>' + status + '</span>' +
        '</div>' +
      '</div>' +
      '<p class="rc-question">' + escapeHTML(item.question) + '</p>' +
      '<div class="rc-answers">' +
        '<div class="rc-answer-row">' +
          '<span class="rc-answer-label">Your Answer</span>' +
          userAnswerHTML +
        '</div>' +
        (!item.wasCorrect ?
          '<div class="rc-answer-row">' +
            '<span class="rc-answer-label">Correct Answer</span>' +
            '<span class="rc-ans rc-ans-correct">' + escapeHTML(item.correct) + '</span>' +
          '</div>' : '') +
      '</div>';

    reviewCardsGrid.appendChild(card);
  });
};

// Simple HTML escape to avoid XSS from API content
const escapeHTML = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

// ── FILTER TABS ───────────────────────────────────────────────
// Demonstrates: event delegation, data attributes, querySelectorAll
const filterTabs = document.querySelectorAll('.review-tab');

filterTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    // Update active tab
    filterTabs.forEach((t) => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');

    const filter = tab.dataset.filter; // 'all' | 'correct' | 'wrong' | 'skipped'
    const cards  = reviewCardsGrid.querySelectorAll('.review-card');

    cards.forEach((card) => {
      if (filter === 'all' || card.dataset.status === filter) {
        card.style.display = '';
      } else {
        card.style.display = 'none';
      }
    });

    // Show empty state if all filtered out
    const visible = [...cards].filter((c) => c.style.display !== 'none');
    let emptyMsg = reviewCardsGrid.querySelector('.review-empty-msg');
    if (visible.length === 0) {
      if (!emptyMsg) {
        emptyMsg = document.createElement('p');
        emptyMsg.className = 'review-empty-msg';
        reviewCardsGrid.appendChild(emptyMsg);
      }
      emptyMsg.textContent = 'No ' + filter + ' answers to show.';
    } else if (emptyMsg) {
      emptyMsg.remove();
    }
  });
});

// ── INIT ──────────────────────────────────────────────────────
const init = () => {
  const results = loadResults();
  if (!results) return;

  const setup    = loadSetup();
  const rankInfo = autoSaveToLeaderboard(results, setup);
  renderResults(results, setup, rankInfo);
};

init();