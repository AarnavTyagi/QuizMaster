/**
 * nav.js — Shared Navigation Script
 * Handles: navbar scroll effect, hamburger menu toggle, active link
 * Concepts: DOM manipulation, event listeners, classList, BOM (window)
 */

// ── DOM references ──────────────────────────────────────────
const navbar       = document.getElementById('navbar');
const hamburgerBtn = document.getElementById('hamburgerBtn');
const mobileMenu   = document.getElementById('mobileMenu');

// ── Navbar scroll shadow ─────────────────────────────────────
// Uses window.addEventListener (BOM) and classList
const handleScroll = () => {
  if (window.scrollY > 20) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
};

window.addEventListener('scroll', handleScroll);
handleScroll(); // Run once on load

// ── Hamburger / Mobile Menu ──────────────────────────────────
// Demonstrates: event listener, ARIA attribute manipulation
if (hamburgerBtn && mobileMenu) {
  hamburgerBtn.addEventListener('click', () => {
    const isOpen = mobileMenu.classList.contains('open');

    if (isOpen) {
      // Close menu
      mobileMenu.classList.remove('open');
      hamburgerBtn.classList.remove('open');
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    } else {
      // Open menu
      mobileMenu.classList.add('open');
      hamburgerBtn.classList.add('open');
      hamburgerBtn.setAttribute('aria-expanded', 'true');
    }
  });

  // Close mobile menu when a link inside it is clicked
  // Demonstrates: event delegation with closest()
  mobileMenu.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link) {
      mobileMenu.classList.remove('open');
      hamburgerBtn.classList.remove('open');
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Close mobile menu on outside click
  document.addEventListener('click', (event) => {
    const clickedOutside =
      !mobileMenu.contains(event.target) &&
      !hamburgerBtn.contains(event.target);

    if (clickedOutside && mobileMenu.classList.contains('open')) {
      mobileMenu.classList.remove('open');
      hamburgerBtn.classList.remove('open');
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    }
  });
}

// ── Console debug message ─────────────────────────────────────
// Demonstrates: console.log, console.table
console.log('%c QuizMaster Loaded ', 'background:#ff6b35;color:#fff;font-weight:bold;border-radius:4px;padding:4px 8px;');
console.table({
  Page: document.title,
  URL: window.location.href,
  NavbarScrolled: navbar ? navbar.classList.contains('scrolled') : false,
});
// ── Load theme early to prevent flash of wrong theme ─────────
(function() {
  const saved = localStorage.getItem('quizmasterTheme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
})();