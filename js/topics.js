/**
 * topics.js — Topic, Difficulty, Timer & Player Name Selection
 */

'use strict';

const quizSetup = {
  playerName: '',
  topic:      null,
  topicName:  null,
  difficulty: null,
  timePerQ:   null,
};

const playerNameField = document.getElementById('playerNameField');
const nameHint        = document.getElementById('nameHint');
const topicsGrid      = document.getElementById('topicsGrid');
const difficultyGrid  = document.getElementById('difficultyGrid');
const timerGrid       = document.getElementById('timerGrid');
const startQuizBtn    = document.getElementById('startQuizBtn');
const sumName         = document.getElementById('sumName');
const sumTopic        = document.getElementById('sumTopic');
const sumDiff         = document.getElementById('sumDiff');
const sumTimer        = document.getElementById('sumTimer');
const startBtnText    = document.getElementById('startBtnText');

const capitalize = (str) => str.charAt(0).toUpperCase() + str.slice(1);

const clearSelection = (container) => {
  container.querySelectorAll('button').forEach((btn) => {
    btn.classList.remove('selected');
    btn.setAttribute('aria-checked', 'false');
  });
};

const updateSummaryAndValidate = () => {
  const name = quizSetup.playerName.trim();
  sumName.textContent  = name || '—';
  sumTopic.textContent = quizSetup.topicName  || '—';
  sumDiff.textContent  = quizSetup.difficulty ? capitalize(quizSetup.difficulty) : '—';
  sumTimer.textContent = quizSetup.timePerQ   ? quizSetup.timePerQ + 's' : '—';

  const missing = [];
  if (!name)                 missing.push('name');
  if (!quizSetup.topic)      missing.push('topic');
  if (!quizSetup.difficulty) missing.push('difficulty');
  if (!quizSetup.timePerQ)   missing.push('timer');

  const ready = missing.length === 0;

  if (ready) {
    startQuizBtn.removeAttribute('disabled');
    startQuizBtn.removeAttribute('aria-disabled');
    startBtnText.textContent = "Let's Go, " + name + "! 🚀";
  } else {
    startQuizBtn.setAttribute('disabled', 'true');
    startQuizBtn.setAttribute('aria-disabled', 'true');
    startBtnText.textContent = 'Still needed: ' + missing.join(', ');
  }
};

// Player name input handler
playerNameField.addEventListener('input', () => {
  const val = playerNameField.value.trim();

  if (val.length === 0) {
    nameHint.textContent = 'Your name will automatically appear on the leaderboard after the quiz. ✨';
    nameHint.style.color = '';
    playerNameField.classList.remove('input-valid', 'input-invalid');
    quizSetup.playerName = '';
  } else if (val.length < 2) {
    nameHint.textContent = '⚠️ Name must be at least 2 characters.';
    nameHint.style.color = 'var(--color-warning)';
    playerNameField.classList.remove('input-valid');
    playerNameField.classList.add('input-invalid');
    quizSetup.playerName = '';
  } else {
    nameHint.textContent = '👋 Hello, ' + val + '! Your score will be saved automatically.';
    nameHint.style.color = 'var(--color-success)';
    playerNameField.classList.remove('input-invalid');
    playerNameField.classList.add('input-valid');
    quizSetup.playerName = val;
  }

  updateSummaryAndValidate();
});

playerNameField.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && quizSetup.playerName.length >= 2) {
    const firstCard = topicsGrid.querySelector('.topic-select-card');
    if (firstCard) firstCard.focus();
  }
});

// Topic selection
topicsGrid.addEventListener('click', (event) => {
  const card = event.target.closest('.topic-select-card');
  if (!card) return;
  clearSelection(topicsGrid);
  card.classList.add('selected');
  card.setAttribute('aria-checked', 'true');
  quizSetup.topic     = Number(card.dataset.topic);
  quizSetup.topicName = card.dataset.name;
  console.log('Topic selected:', quizSetup.topicName);
  updateSummaryAndValidate();
});

// Difficulty selection
difficultyGrid.addEventListener('click', (event) => {
  const card = event.target.closest('.diff-card');
  if (!card) return;
  clearSelection(difficultyGrid);
  card.classList.add('selected');
  card.setAttribute('aria-checked', 'true');
  quizSetup.difficulty = card.dataset.difficulty;
  updateSummaryAndValidate();
});

// Timer selection
timerGrid.addEventListener('click', (event) => {
  const card = event.target.closest('.timer-card');
  if (!card) return;
  clearSelection(timerGrid);
  card.classList.add('selected');
  card.setAttribute('aria-checked', 'true');
  quizSetup.timePerQ = Number(card.dataset.time);
  updateSummaryAndValidate();
});

// Start quiz
startQuizBtn.addEventListener('click', () => {
  const name = quizSetup.playerName.trim();
  if (!name || !quizSetup.topic || !quizSetup.difficulty || !quizSetup.timePerQ) return;
  sessionStorage.setItem('quizSetup', JSON.stringify(quizSetup));
  console.log('Quiz starting. Setup:', quizSetup);
  window.location.href = 'quiz.html';
});

// Restore name from previous session
const restoreName = () => {
  const raw = sessionStorage.getItem('quizSetup');
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    if (saved.playerName) {
      playerNameField.value = saved.playerName;
      quizSetup.playerName  = saved.playerName;
      nameHint.textContent  = '👋 Welcome back, ' + saved.playerName + '!';
      nameHint.style.color  = 'var(--color-success)';
      playerNameField.classList.add('input-valid');
    }
  } catch (e) {
    console.warn('Could not restore name:', e);
  }
};

// URL param auto-select
const checkURLParams = () => {
  const params    = new URLSearchParams(window.location.search);
  const topicSlug = params.get('topic');
  const topicMap  = {
    'general':    { id: 9,  name: 'General Knowledge' },
    'science':    { id: 17, name: 'Science & Nature' },
    'math':       { id: 19, name: 'Mathematics' },
    'history':    { id: 23, name: 'History' },
    'geography':  { id: 22, name: 'Geography' },
    'technology': { id: 18, name: 'Technology' },
  };
  if (topicSlug && topicMap[topicSlug]) {
    const { id, name } = topicMap[topicSlug];
    topicsGrid.querySelectorAll('.topic-select-card').forEach((card) => {
      if (Number(card.dataset.topic) === id) {
        card.classList.add('selected');
        card.setAttribute('aria-checked', 'true');
      }
    });
    quizSetup.topic     = id;
    quizSetup.topicName = name;
  }
};

restoreName();
checkURLParams();
updateSummaryAndValidate();
playerNameField.focus();
console.log('%c topics.js initialized', 'color:#a0a0c0;');