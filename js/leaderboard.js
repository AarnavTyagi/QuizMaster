/**
 * leaderboard.js — Leaderboard with Improvement Tips
 * Every player's row includes a personalised tip based on their performance.
 *
 * Concepts: localStorage, JSON.parse/stringify, Array.forEach/slice/sort,
 *   DOM manipulation, template literals, event listeners, switch/if-else,
 *   arrow functions, object destructuring, modals
 */

'use strict';

// DOM refs
const podiumDisplay = document.getElementById('podiumDisplay');
const podiumEmpty   = document.getElementById('podiumEmpty');
const lbTableBody   = document.getElementById('lbTableBody');
const lbEmpty       = document.getElementById('lbEmpty');
const clearLbBtn    = document.getElementById('clearLbBtn');
const clearModal    = document.getElementById('clearModal');
const confirmClear  = document.getElementById('confirmClearBtn');
const cancelClear   = document.getElementById('cancelClearBtn');

// ── IMPROVEMENT TIPS ENGINE ────────────────────────────────────
/**
 * Returns a personalised tip string based on the player's result.
 * Demonstrates: if/else chain, object destructuring, template literals
 */
const getImprovementTip = ({ percentage, difficulty, wrong, skipped, total }) => {
  // Perfect score
  if (percentage === 100) {
    return '🌟 Perfect score! Try a harder difficulty next time.';
  }

  // Lots of skips — speed issue
  if (skipped >= Math.floor(total * 0.4)) {
    return '⏩ You skipped ' + skipped + ' questions. Try a longer timer (60s) to think more carefully.';
  }

  // Many wrong answers on easy
  if (difficulty === 'easy' && percentage < 60) {
    return '📗 Struggling on Easy? Review the basics and try again — you\'ve got this!';
  }

  // Score band + difficulty based tips
  if (percentage >= 90) {
    if (difficulty === 'easy')   return '🔥 Easy is too easy for you! Upgrade to Medium or Hard.';
    if (difficulty === 'medium') return '👏 Crushing Medium! Time to try Hard difficulty.';
    return '🏆 Near-perfect on Hard — you are elite. Try a different topic!';
  }

  if (percentage >= 75) {
    if (difficulty === 'hard') return '💪 Great job on Hard! Review the ' + wrong + ' wrong answers to perfect your score.';
    return '📈 Almost there! Focus on the ' + wrong + ' questions you got wrong and retake.';
  }

  if (percentage >= 60) {
    return '📖 Good effort! Re-read the topics you missed and try again — you\'re close to mastering it.';
  }

  if (percentage >= 40) {
    return '🎯 You answered ' + (total - wrong - skipped) + '/' + total + ' correctly. Slow down and read each question carefully.';
  }

  // Low score
  if (difficulty === 'hard') return '😅 Hard difficulty is tough. Start with Easy or Medium to build confidence.';
  return '🔁 Don\'t give up! Every attempt improves your knowledge. Try the same topic again.';
};

// ── LOAD LEADERBOARD ──────────────────────────────────────────
const getLeaderboard = () => {
  const raw = localStorage.getItem('quizmasterLeaderboard');
  return raw ? JSON.parse(raw) : [];
};

// ── RENDER PODIUM (top 3) ─────────────────────────────────────
const renderPodium = (entries) => {
  if (entries.length === 0) {
    podiumEmpty.classList.remove('hidden');
    podiumDisplay.innerHTML = '';
    return;
  }
  podiumEmpty.classList.add('hidden');

  const top3       = entries.slice(0, 3);
  // Visual order: 2nd | 1st | 3rd
  const order      = [1, 0, 2];
  const barClass   = ['podium-bar-2', 'podium-bar-1', 'podium-bar-3'];
  const rankLabels = ['2', '1', '3'];
  const medals     = ['🥈', '🥇', '🥉'];

  let html = '';

  order.forEach((dataIdx, visIdx) => {
    const e = top3[dataIdx];
    if (!e) return;
    const letter = e.name.charAt(0).toUpperCase();
    html +=
      '<div class="podium-place" role="listitem">' +
        '<div class="podium-crown" aria-hidden="true">' + medals[visIdx] + '</div>' +
        '<div class="podium-avatar" aria-label="' + e.name + '">' + letter + '</div>' +
        '<p class="podium-name">' + e.name + '</p>' +
        '<p class="podium-score">' + e.score + '/' + e.total + ' &bull; ' + e.percentage + '%</p>' +
        '<div class="podium-bar ' + barClass[visIdx] + '" aria-label="Rank ' + rankLabels[visIdx] + '">' +
          '<span class="podium-rank">' + rankLabels[visIdx] + '</span>' +
        '</div>' +
      '</div>';
  });

  podiumDisplay.innerHTML = html;
};

// ── RENDER TABLE WITH TIPS ────────────────────────────────────
const renderTable = (entries) => {
  if (entries.length === 0) {
    lbTableBody.innerHTML = '';
    lbEmpty.classList.remove('hidden');
    return;
  }
  lbEmpty.classList.add('hidden');

  let rows = '';

  entries.forEach((entry, idx) => {
    // Rank display
    let rankCell;
    switch (idx) {
      case 0:  rankCell = '🥇'; break;
      case 1:  rankCell = '🥈'; break;
      case 2:  rankCell = '🥉'; break;
      default: rankCell = (idx + 1) + '.';
    }

    const diffClass = entry.difficulty || 'easy';
    const tip       = getImprovementTip(entry);

    // Score bar visualisation
    const barWidth  = entry.percentage;
    let barColor;
    if (entry.percentage >= 75)      barColor = 'var(--color-success)';
    else if (entry.percentage >= 50) barColor = 'var(--diff-medium)';
    else                              barColor = 'var(--color-danger)';

    rows +=
      '<tr class="lb-row">' +
        '<td class="lb-rank-cell">' + rankCell + '</td>' +
        '<td class="lb-name-cell">' +
          '<strong>' + entry.name + '</strong>' +
          '<div class="lb-score-bar-wrap" title="' + entry.percentage + '%">' +
            '<div class="lb-score-bar" style="width:' + barWidth + '%;background:' + barColor + '"></div>' +
          '</div>' +
        '</td>' +
        '<td>' + entry.topicName + '</td>' +
        '<td><span class="lb-badge-diff ' + diffClass + '">' + entry.difficulty + '</span></td>' +
        '<td>' + entry.score + '/' + entry.total + '</td>' +
        '<td class="lb-score-pct">' + entry.percentage + '%</td>' +
        '<td>' + entry.date + '</td>' +
        '<td class="lb-tip-cell">' +
          '<div class="lb-tip">' +
            '<span class="lb-tip-icon" aria-hidden="true">&#x1F4A1;</span>' +
            '<span class="lb-tip-text">' + tip + '</span>' +
          '</div>' +
        '</td>' +
      '</tr>';
  });

  lbTableBody.innerHTML = rows;
};

// ── CLEAR LEADERBOARD ─────────────────────────────────────────
clearLbBtn.addEventListener('click', () => {
  clearModal.classList.remove('hidden');
});

confirmClear.addEventListener('click', () => {
  localStorage.removeItem('quizmasterLeaderboard');
  clearModal.classList.add('hidden');
  renderPodium([]);
  renderTable([]);
  console.log('%c Leaderboard cleared.', 'color:#e74c3c;');
});

cancelClear.addEventListener('click', () => {
  clearModal.classList.add('hidden');
});

clearModal.addEventListener('click', (e) => {
  if (e.target === clearModal) clearModal.classList.add('hidden');
});

// ── INIT ──────────────────────────────────────────────────────
const init = () => {
  const entries = getLeaderboard();
  console.log('%c Leaderboard: ' + entries.length + ' entries', 'color:#ff6b35;');
  renderPodium(entries);
  renderTable(entries);
};

init();