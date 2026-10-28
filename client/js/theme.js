/* ============================================================
   BidDrive — theme.js
   Light / Dark mode toggle. The saved theme is applied before first
   paint by the small inline script in <head>; this file handles switching.
============================================================ */

const THEME_KEY = 'bd_theme';

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.getAttribute('data-theme') !== 'dark';
  if (dark) root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch (e) { /* storage unavailable */ }
}
