/**
 * theme.js — Light/Dark Mode Toggle + Font Selector
 * Injects controls into the navbar and persists preferences via localStorage.
 *
 * Concepts: localStorage, classList, CSS variables, event listeners,
 *   DOM manipulation, template literals, arrow functions
 */

'use strict';

// ── FONTS ─────────────────────────────────────────────────────
const FONTS = [
  { id: 'syne',       label: 'Syne',       display: 'Syne',        body: 'DM Sans',     link: null }, // default (already loaded)
  { id: 'playfair',   label: 'Playfair',   display: 'Playfair Display', body: 'Source Sans 3',  link: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;800&family=Source+Sans+3:ital,wght@0,300;0,400;0,500;1,300&display=swap' },
  { id: 'space',      label: 'Space',      display: 'Space Grotesk',    body: 'Space Grotesk',  link: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&display=swap' },
  { id: 'montserrat', label: 'Montserrat', display: 'Montserrat',       body: 'Nunito',         link: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Nunito:ital,wght@0,300;0,400;0,500;1,300&display=swap' },
  { id: 'inter',      label: 'Inter',      display: 'Inter',            body: 'Inter',          link: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap' },
];

// ── STORAGE KEYS ──────────────────────────────────────────────
const THEME_KEY = 'quizmasterTheme';
const FONT_KEY  = 'quizmasterFont';

// ── STATE ─────────────────────────────────────────────────────
let currentTheme = localStorage.getItem(THEME_KEY) || 'dark';
let currentFont  = localStorage.getItem(FONT_KEY)  || 'syne';

// ── APPLY THEME ───────────────────────────────────────────────
const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme);
  currentTheme = theme;
  localStorage.setItem(THEME_KEY, theme);

  // Update toggle button icon if it exists
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    btn.innerHTML = theme === 'dark'
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  }
};

// ── APPLY FONT ────────────────────────────────────────────────
const loadedFontLinks = new Set();

const applyFont = (fontId) => {
  const font = FONTS.find(f => f.id === fontId) || FONTS[0];
  currentFont = font.id;
  localStorage.setItem(FONT_KEY, font.id);

  // Inject Google Fonts link if not already loaded
  if (font.link && !loadedFontLinks.has(font.id)) {
    const link = document.createElement('link');
    link.rel  = 'stylesheet';
    link.href = font.link;
    document.head.appendChild(link);
    loadedFontLinks.add(font.id);
  }

  // Update CSS variables
  document.documentElement.style.setProperty('--font-display', `'${font.display}', sans-serif`);
  document.documentElement.style.setProperty('--font-body',    `'${font.body}', sans-serif`);

  // Update dropdown label
  const label = document.getElementById('fontDropdownLabel');
  if (label) label.textContent = font.label;

  // Update active state in list
  document.querySelectorAll('.font-option').forEach(el => {
    el.classList.toggle('active', el.dataset.font === font.id);
    el.setAttribute('aria-selected', el.dataset.font === font.id);
  });
};

// ── BUILD CONTROLS HTML ───────────────────────────────────────
const buildControls = () => {
  const wrap = document.createElement('div');
  wrap.className = 'navbar-controls';
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Display preferences');

  // Theme toggle button
  const themeBtn = document.createElement('button');
  themeBtn.id        = 'themeToggleBtn';
  themeBtn.className = 'navbar-ctrl-btn theme-toggle-btn';
  themeBtn.title     = 'Toggle light/dark mode';
  themeBtn.addEventListener('click', () => {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  });

  // Font dropdown
  const fontWrap = document.createElement('div');
  fontWrap.className = 'font-dropdown-wrap';
  fontWrap.setAttribute('role', 'combobox');
  fontWrap.setAttribute('aria-expanded', 'false');
  fontWrap.setAttribute('aria-haspopup', 'listbox');

  const fontTrigger = document.createElement('button');
  fontTrigger.className = 'navbar-ctrl-btn font-trigger-btn';
  fontTrigger.title     = 'Select font';
  fontTrigger.setAttribute('aria-label', 'Select font');
  fontTrigger.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
    <span id="fontDropdownLabel">${FONTS.find(f => f.id === currentFont)?.label || 'Font'}</span>
    <svg class="font-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
  `;

  const fontList = document.createElement('ul');
  fontList.className = 'font-dropdown-list';
  fontList.setAttribute('role', 'listbox');
  fontList.setAttribute('aria-label', 'Font options');

  FONTS.forEach(font => {
    const li = document.createElement('li');
    li.className     = 'font-option' + (font.id === currentFont ? ' active' : '');
    li.dataset.font  = font.id;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', font.id === currentFont);
    li.style.setProperty('--font-preview', `'${font.display}', sans-serif`);
    li.innerHTML = `<span class="font-option-name">${font.label}</span><span class="font-option-preview">Aa</span>`;

    li.addEventListener('click', () => {
      applyFont(font.id);
      closeDropdown();
    });
    fontList.appendChild(li);
  });

  // Dropdown toggle
  let dropdownOpen = false;

  const openDropdown = () => {
    dropdownOpen = true;
    fontWrap.classList.add('open');
    fontWrap.setAttribute('aria-expanded', 'true');
  };

  const closeDropdown = () => {
    dropdownOpen = false;
    fontWrap.classList.remove('open');
    fontWrap.setAttribute('aria-expanded', 'false');
  };

  fontTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdownOpen ? closeDropdown() : openDropdown();
  });

  // Close on outside click
  document.addEventListener('click', (e) => {
    if (!fontWrap.contains(e.target)) closeDropdown();
  });

  // Keyboard nav
  fontTrigger.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDropdown();
    if (e.key === 'ArrowDown') { e.preventDefault(); openDropdown(); fontList.querySelector('.font-option')?.focus(); }
  });

  fontList.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeDropdown(); fontTrigger.focus(); }
  });

  fontWrap.appendChild(fontTrigger);
  fontWrap.appendChild(fontList);

  wrap.appendChild(themeBtn);
  wrap.appendChild(fontWrap);
  return wrap;
};

// ── INJECT INTO NAVBAR ────────────────────────────────────────
const injectControls = () => {
  const navInner = document.querySelector('.nav-inner');
  if (!navInner) return;

  const controls = buildControls();

  // Insert before the nav-cta (Start Quiz button) or hamburger
  const navCta = navInner.querySelector('.nav-cta') || navInner.querySelector('.hamburger');
  if (navCta) {
    navInner.insertBefore(controls, navCta);
  } else {
    navInner.appendChild(controls);
  }

  // Apply initial states
  applyTheme(currentTheme);
  applyFont(currentFont);
};

// ── INIT ──────────────────────────────────────────────────────
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', injectControls);
} else {
  injectControls();
}