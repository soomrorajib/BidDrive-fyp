/* ============================================================
   BidDrive — app.js
   Main application router & initialization
============================================================ */

/* ── Page router ── */
function showPage(name) {
  if ((name === 'dashboard' || name === 'list') && !currentUser) {
    toast('Please sign in first', 'info');
    showPage('login');
    return;
  }
  if (name === 'admin') {
    if (!currentUser || currentUser.role !== 'admin') {
      toast('Admin access required. Use the Admin demo login.', 'error');
      showPage('login');
      return;
    }
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  const renderers = {
    home:      renderHome,
    watchlist: () => { renderWatchlistPage(); renderWatchlist(); },
    how:       renderHowPage,
    notif:     renderNotifPage,
    dashboard: renderDashboard,
    admin:     renderAdmin,
    login:     renderLogin,
    signup:    renderSignup,
  };
  if (renderers[name]) renderers[name]();

  const page = document.getElementById('page-' + name);
  if (page) page.classList.add('active');

  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  const navLink = document.getElementById('nl-' + name);
  if (navLink) navLink.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── Auth guard helper ── */
function requireAuth() {
  if (!currentUser) {
    toast('Please sign in to list a vehicle', 'info');
    showPage('login');
  } else {
    showPage('dashboard');
    setTimeout(() => dashSection('list-vehicle', document.querySelector('.sb-link:nth-child(5)')), 100);
  }
}

/* ── App init ──
   Order matters: restore any saved session first (so the navbar shows the
   right state immediately), then pull live auctions from the API, then render.
*/
window.addEventListener('DOMContentLoaded', async () => {
  const homeEl = document.getElementById('page-home');
  homeEl.innerHTML = '<div style="padding:80px;text-align:center;color:var(--txt3)">Connecting to BidDrive…</div>';

  await restoreSession();
  await loadAuctions();

  renderHome();
  startTimers();
  updateNotifDot();
  checkForPasswordResetLink();

  // Keep the hero stats fresh while the home page is open
  setInterval(() => {
    if (document.getElementById('page-home').classList.contains('active')) loadHomeStats();
  }, 30000);
});
