/**
 * quiz.js — Core Quiz Engine
 * Handles: API fetch, question rendering, timer, scoring, navigation
 *
 * Concepts covered:
 *  - Variables: let, const (scope & mutability)
 *  - Data Types: Strings, Numbers, Booleans, Arrays, Objects, null
 *  - Arrow functions, default parameters, closures
 *  - Control flow: if/else, switch, for loops, break/continue
 *  - Array methods: map, filter, sort, forEach, find
 *  - DOM manipulation: querySelector, createElement, innerHTML, classList, textContent
 *  - Events: addEventListener, event delegation, event.target
 *  - Async JS: fetch(), async/await, Promises, try/catch
 *  - JSON: JSON.parse, JSON.stringify
 *  - BOM: window.location, sessionStorage, setInterval, clearInterval
 *  - Destructuring: object & array destructuring
 *  - Spread operator, template literals
 *  - Higher-order functions, closures (timer uses closure over question index)
 */

'use strict';

// ── CONSTANTS ────────────────────────────────────────────────
const API_BASE_URL    = 'https://opentdb.com/api.php';
const QUESTION_COUNT  = 10;
const CIRCUMFERENCE   = 2 * Math.PI * 25; // SVG circle r=25 => 157.07

// ── DOM REFERENCES ────────────────────────────────────────────
const quizLoading     = document.getElementById('quizLoading');
const quizError       = document.getElementById('quizError');
const quizArena       = document.getElementById('quizArena');

// Header bar
const quizTopicTag    = document.getElementById('quizTopicTag');
const quizDiffTag     = document.getElementById('quizDiffTag');
const currentQNum     = document.getElementById('currentQNum');
const totalQNum       = document.getElementById('totalQNum');
const timerDisplay    = document.getElementById('timerDisplay');
const timerRingFill   = document.getElementById('timerRingFill');
const quizProgressFill = document.getElementById('quizProgressFill');

// Question card
const questionNumberLabel = document.getElementById('questionNumberLabel');
const questionText        = document.getElementById('questionText');
const optionsGrid         = document.getElementById('optionsGrid');

// Feedback
const feedbackBanner      = document.getElementById('feedbackBanner');
const feedbackIcon        = document.getElementById('feedbackIcon');
const feedbackResult      = document.getElementById('feedbackResult');
const feedbackCorrect     = document.getElementById('feedbackCorrect');

// Navigation
const nextBtn             = document.getElementById('nextBtn');
const nextBtnLabel        = document.getElementById('nextBtnLabel');

// Score
const liveScore           = document.getElementById('liveScore');
const livePossible        = document.getElementById('livePossible');

// Modals
const quitModal           = document.getElementById('quitModal');
const quitQuizBtn         = document.getElementById('quitQuizBtn');
const confirmQuitBtn      = document.getElementById('confirmQuitBtn');
const cancelQuitBtn       = document.getElementById('cancelQuitBtn');

// Error state
const errorMessage        = document.getElementById('errorMessage');
const retryBtn            = document.getElementById('retryBtn');

// ── STATE VARIABLES ───────────────────────────────────────────
// let — mutable state; const — immutable references
let questions         = [];       // Array of question objects from API
let currentIndex      = 0;        // Number: current question index
let score             = 0;        // Number: correct answer count
let timerInterval     = null;     // Timer ID (BOM: setInterval)
let timeRemaining     = 30;       // Number: seconds left
let answered          = false;    // Boolean: has user answered current question
let skippedCount      = 0;        // Number: questions skipped by timer
let totalTimeUsed     = 0;        // Number: total seconds spent

// These are set from sessionStorage
let setup = {};

// ── UTILITY FUNCTIONS ─────────────────────────────────────────

/**
 * decodeHTML — decodes HTML entities from OpenTDB API responses
 * Demonstrates: DOM element as utility (createElement), textContent
 * @param {string} html - raw HTML-encoded string
 * @returns {string} - decoded plain text
 */
const decodeHTML = (html) => {
  const el = document.createElement('textarea');
  el.innerHTML = html;
  return el.value;
};

/**
 * shuffleArray — Fisher-Yates shuffle
 * Demonstrates: for loop with decrement, destructuring swap, spread operator
 * @param {Array} arr - input array
 * @returns {Array} - new shuffled array
 */
const shuffleArray = (arr) => {
  const copy = [...arr]; // spread to avoid mutating original
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]]; // array destructuring swap
  }
  return copy;
};

/**
 * showElement / hideElement — toggle visibility using classList
 * Demonstrates: arrow functions, classList methods
 */
const showElement = (el) => el.classList.remove('hidden');
const hideElement = (el) => el.classList.add('hidden');

// ── LOAD SETUP FROM SESSION STORAGE ──────────────────────────
// Demonstrates: JSON.parse, sessionStorage, BOM: window.location
const loadSetup = () => {
  const raw = sessionStorage.getItem('quizSetup');

  if (!raw) {
    // No setup found — redirect to topics
    console.warn('No quiz setup in sessionStorage. Redirecting...');
    window.location.href = 'topics.html';
    return false;
  }

  // Destructuring: extract topic, topicName, difficulty, timePerQ from object
  const { topic, topicName, difficulty, timePerQ } = JSON.parse(raw);
  setup = { topic, topicName, difficulty, timePerQ };

  console.log('%c Quiz Setup Loaded:', 'color:#ff6b35;font-weight:bold;');
  console.table(setup);

  return true;
};

// ── FETCH QUESTIONS FROM API ──────────────────────────────────
// Demonstrates: async/await, fetch, Promises, try/catch, URL construction
const fetchQuestions = async () => {
  // Build API URL with query parameters
  const url = `${API_BASE_URL}?amount=${QUESTION_COUNT}&category=${setup.topic}&difficulty=${setup.difficulty}&type=multiple`;

  console.log(`Fetching: ${url}`);

  try {
    const response = await fetch(url);

    // Check HTTP status
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();    // Parse JSON response
    console.log('API Response:', data);

    // OpenTDB response_code: 0 = success, 1 = no results
    if (data.response_code !== 0) {
      throw new Error(
        data.response_code === 1
          ? 'Not enough questions for this category and difficulty. Please try different settings.'
          : `API error code: ${data.response_code}`
      );
    }

    // Map API data to our format
    // Demonstrates: Array.map(), object destructuring, spread operator
    questions = data.results.map((q, index) => {
      const { question, correct_answer, incorrect_answers, category, difficulty } = q;

      // Combine and shuffle all options
      const allOptions = shuffleArray([
        correct_answer,
        ...incorrect_answers   // spread operator to merge arrays
      ]);

      return {
        id:         index,
        text:       decodeHTML(question),
        correct:    decodeHTML(correct_answer),
        options:    allOptions.map(decodeHTML), // map to decode all options
        category:   decodeHTML(category),
        difficulty: difficulty,
        userAnswer: null,    // will be set when user answers
        wasSkipped: false,   // true if time ran out
      };
    });

    return true;
  } catch (error) {
    console.error('Fetch error:', error);
    errorMessage.textContent = error.message || 'Failed to load questions. Please try again.';
    return false;
  }
};

// ── TIMER LOGIC ──────────────────────────────────────────────
// Demonstrates: setInterval, clearInterval (BOM), closure, CSS manipulation

/**
 * Starts the countdown timer for the current question.
 * Uses closure: the interval callback closes over `timeRemaining`.
 */
const startTimer = () => {
  // Reset timer state
  timeRemaining = setup.timePerQ;
  answered = false;

  // Reset ring fill
  timerRingFill.style.strokeDashoffset = '0';
  timerRingFill.classList.remove('warning', 'danger');
  timerDisplay.textContent = timeRemaining;

  // Clear any previous interval
  clearInterval(timerInterval);

  const totalTime = setup.timePerQ; // capture for calculation

  timerInterval = setInterval(() => {
    timeRemaining--;           // decrement
    totalTimeUsed++;           // track total time used

    // Update display
    timerDisplay.textContent = timeRemaining;

    // Update SVG ring using stroke-dashoffset
    const progress = timeRemaining / totalTime;       // 0.0 — 1.0
    const offset   = CIRCUMFERENCE * (1 - progress);  // inverse: 0 = full
    timerRingFill.style.strokeDashoffset = offset;

    // Color changes based on urgency
    if (timeRemaining <= 5) {
      timerRingFill.classList.add('danger');
      timerRingFill.classList.remove('warning');
    } else if (timeRemaining <= Math.floor(totalTime * 0.4)) {
      timerRingFill.classList.add('warning');
    }

    // Timer expired — auto-skip question
    if (timeRemaining <= 0) {
      clearInterval(timerInterval);
      handleSkip();
    }
  }, 1000);
};

/**
 * Stops the timer and adds remaining time to total used.
 */
const stopTimer = () => {
  clearInterval(timerInterval);
};

// ── RENDER QUESTION ────────────────────────────────────────────
// Demonstrates: DOM manipulation, innerHTML, createElement, forEach, template literals
const renderQuestion = () => {
  const q = questions[currentIndex];
  if (!q) return;

  // Update progress info
  currentQNum.textContent     = currentIndex + 1;
  totalQNum.textContent       = questions.length;
  questionNumberLabel.textContent = `Q${currentIndex + 1}`;
  questionText.textContent    = q.text;

  // Update progress bar
  const progressPct = (currentIndex / questions.length) * 100;
  quizProgressFill.style.width = `${progressPct}%`;
  quizProgressFill.parentElement.setAttribute('aria-valuenow', progressPct);

  // Clear previous options
  optionsGrid.innerHTML = '';

  // Define letter labels for A, B, C, D
  const labels = ['A', 'B', 'C', 'D'];

  // Create option buttons using forEach
  // Demonstrates: forEach, arrow function, createElement, addEventListener
  q.options.forEach((optionText, idx) => {
    const btn = document.createElement('button');
    btn.classList.add('option-btn');
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');

    // Template literal for inner HTML
    btn.innerHTML = `
      <span class="option-label" aria-hidden="true">${labels[idx]}</span>
      <span class="option-text">${optionText}</span>
    `;

    // Click handler for each option
    btn.addEventListener('click', () => handleAnswer(optionText, btn));
    optionsGrid.appendChild(btn);
  });

  // Hide feedback and next button
  hideElement(feedbackBanner);
  hideElement(nextBtn);

  // Reset feedback classes
  feedbackBanner.className = 'feedback-banner';

  // Animate card in
  questionCard.style.animation = 'none';
  void questionCard.offsetHeight; // Force reflow to restart animation
  questionCard.style.animation = '';

  // Update live score display
  liveScore.textContent    = score;
  livePossible.textContent = currentIndex;

  // Start timer
  startTimer();
};

// ── HANDLE ANSWER ─────────────────────────────────────────────
// Demonstrates: event handler, conditional logic, DOM manipulation
const handleAnswer = (selectedOption, clickedBtn) => {
  // Prevent double-answering
  if (answered) return;
  answered = true;

  stopTimer();

  const q = questions[currentIndex];
  q.userAnswer = selectedOption;

  const isCorrect = selectedOption === q.correct;

  // Disable all options and mark correct/wrong
  // Demonstrates: querySelectorAll, forEach, conditional class assignment
  const allOptions = optionsGrid.querySelectorAll('.option-btn');
  allOptions.forEach((btn) => {
    btn.disabled = true;
    btn.setAttribute('aria-checked', 'false');

    // Find the text span inside this button
    const textSpan = btn.querySelector('.option-text');
    if (textSpan.textContent === q.correct) {
      btn.classList.add('correct');
    }
  });

  if (!isCorrect) {
    clickedBtn.classList.add('wrong');
  }

  clickedBtn.setAttribute('aria-checked', 'true');

  // Update score
  if (isCorrect) {
    score++;
    liveScore.textContent = score;
  }

  // Show feedback banner
  showFeedback(isCorrect, q.correct);

  // Show next button
  showElement(nextBtn);

  // Update next button label
  nextBtnLabel.textContent = currentIndex === questions.length - 1
    ? 'See Results'
    : 'Next Question';
};

/**
 * handleSkip — called when timer runs out
 * Demonstrates: object property mutation, conditional rendering
 */
const handleSkip = () => {
  if (answered) return;
  answered = true;

  const q = questions[currentIndex];
  q.wasSkipped = true;
  q.userAnswer = null;
  skippedCount++;

  // Disable all options and show correct answer
  const allOptions = optionsGrid.querySelectorAll('.option-btn');
  allOptions.forEach((btn) => {
    btn.disabled = true;
    const textSpan = btn.querySelector('.option-text');
    if (textSpan.textContent === q.correct) {
      btn.classList.add('correct');
    }
  });

  // Show skipped feedback
  showFeedback(null, q.correct);
  showElement(nextBtn);
  nextBtnLabel.textContent = currentIndex === questions.length - 1
    ? 'See Results'
    : 'Next Question';
};

/**
 * showFeedback — displays the feedback banner
 * Demonstrates: null check, template literals, classList manipulation
 * @param {boolean|null} isCorrect - true = correct, false = wrong, null = skipped
 * @param {string} correctAnswer - the correct answer text
 */
const showFeedback = (isCorrect, correctAnswer) => {
  let icon, resultText, type;

  // switch statement for different states
  switch (isCorrect) {
    case true:
      icon       = '✅';
      resultText = 'Correct!';
      type       = 'correct-fb';
      break;
    case false:
      icon       = '❌';
      resultText = 'Incorrect';
      type       = 'wrong-fb';
      break;
    default: // null = skipped
      icon       = '⏭️';
      resultText = 'Time\'s Up!';
      type       = 'skipped-fb';
  }

  feedbackIcon.textContent    = icon;
  feedbackResult.textContent  = resultText;
  feedbackCorrect.textContent = `Correct answer: ${correctAnswer}`;

  feedbackBanner.className = `feedback-banner ${type}`;
  showElement(feedbackBanner);
};

// ── NEXT BUTTON HANDLER ───────────────────────────────────────
const questionCard = document.getElementById('questionCard');

nextBtn.addEventListener('click', () => {
  currentIndex++;

  if (currentIndex >= questions.length) {
    // Quiz complete — go to results
    finishQuiz();
  } else {
    renderQuestion();
  }
});

// ── FINISH QUIZ ───────────────────────────────────────────────
// Demonstrates: JSON.stringify, sessionStorage, window.location (BOM)
const finishQuiz = () => {
  stopTimer();

  // Build results object
  const results = {
    score,
    total:      questions.length,
    skipped:    skippedCount,
    wrong:      questions.length - score - skippedCount,
    timeUsed:   totalTimeUsed,
    topicName:  setup.topicName,
    difficulty: setup.difficulty,
    timePerQ:   setup.timePerQ,
    // Store each question's outcome for review
    breakdown: questions.map((q) => ({
      question:   q.text,
      correct:    q.correct,
      userAnswer: q.userAnswer,
      wasSkipped: q.wasSkipped,
      wasCorrect: q.userAnswer === q.correct,
    })),
  };

  // Save results to sessionStorage
  sessionStorage.setItem('quizResults', JSON.stringify(results));
  console.log('%c Quiz Complete! Results saved:', 'color:#2ecc71;font-weight:bold;');
  console.table({ Score: score, Total: questions.length, Skipped: skippedCount });

  // Navigate to results page
  window.location.href = 'results.html';
};

// ── QUIT QUIZ HANDLERS ────────────────────────────────────────
// Demonstrates: event listeners, modal show/hide, window.location
quitQuizBtn.addEventListener('click', () => {
  stopTimer();
  showElement(quitModal);
});

confirmQuitBtn.addEventListener('click', () => {
  hideElement(quitModal);
  window.location.href = 'topics.html';
});

cancelQuitBtn.addEventListener('click', () => {
  hideElement(quitModal);
  if (!answered) startTimer(); // Resume timer
});

// Close modal on overlay click (outside modal-box)
quitModal.addEventListener('click', (event) => {
  if (event.target === quitModal) {
    hideElement(quitModal);
    if (!answered) startTimer();
  }
});

// ── RETRY BUTTON ──────────────────────────────────────────────
retryBtn.addEventListener('click', () => {
  initQuiz();
});

// ── INITIALISE QUIZ ───────────────────────────────────────────
// Demonstrates: async/await flow, conditional rendering
const initQuiz = async () => {
  // Show loading, hide others
  showElement(quizLoading);
  hideElement(quizError);
  hideElement(quizArena);

  // Validate setup from sessionStorage
  const setupLoaded = loadSetup();
  if (!setupLoaded) return;

  // Update header tags
  quizTopicTag.textContent = setup.topicName;
  quizDiffTag.textContent  = setup.difficulty;

  // Style difficulty tag based on level
  // Demonstrates: switch statement
  switch (setup.difficulty) {
    case 'easy':
      quizDiffTag.style.color      = 'var(--diff-easy)';
      quizDiffTag.style.background = 'rgba(46,204,113,0.1)';
      break;
    case 'medium':
      quizDiffTag.style.color      = 'var(--diff-medium)';
      quizDiffTag.style.background = 'rgba(243,156,18,0.1)';
      break;
    case 'hard':
      quizDiffTag.style.color      = 'var(--diff-hard)';
      quizDiffTag.style.background = 'rgba(231,76,60,0.1)';
      break;
  }

  // Set total
  totalQNum.textContent = QUESTION_COUNT;

  // Fetch questions from API
  const success = await fetchQuestions();

  if (!success) {
    hideElement(quizLoading);
    showElement(quizError);
    return;
  }

  // Hide loading, show arena
  hideElement(quizLoading);
  showElement(quizArena);

  // Render first question
  renderQuestion();

  console.log('%c Quiz initialized — first question rendered.', 'color:#a0a0c0;');
};

// ── START ─────────────────────────────────────────────────────
initQuiz();