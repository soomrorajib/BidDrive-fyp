/* ============================================================
   BidDrive — utils.js
   Shared utility functions
============================================================ */

/* ── Number formatting ── */
function fmt(n) {
  return parseInt(n).toLocaleString('en-PK');
}

/* PKR in short Pakistani units: full amount under 1 lakh, then X.XL / X.XCr */
function fmtPKRShort(n) {
  n = Number(n) || 0;
  const lakhs = Math.round(n / 1e4) / 10;
  if (n < 1e5) return 'PKR ' + fmt(n);
  if (lakhs < 100) return 'PKR ' + lakhs.toFixed(1) + 'L';
  return 'PKR ' + (n / 1e7).toFixed(1) + 'Cr';
}

function formatTime(sec) {
  if (sec >= 86400) {
    const d = Math.floor(sec / 86400);
    const h = Math.floor((sec % 86400) / 3600);
    return d + 'd ' + h + 'h';
  }
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(sec / 3600)) + ':' + pad(Math.floor((sec % 3600) / 60)) + ':' + pad(sec % 60);
}

/* ── Toast ── */
let _toastTimer = null;
function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'show ' + type;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 3400);
}

/* ── Modals ── */
function openModal(id)  { document.getElementById(id).classList.add('open');    }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ── Car SVG illustration ── */
function carSVG(c1) {
  return `<svg width="140" height="60" viewBox="0 0 200 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="16" y="28" width="168" height="34" rx="10" fill="${c1}" opacity=".92"/>
    <rect x="46" y="14" width="108" height="22" rx="7" fill="${c1}"/>
    <circle cx="54"  cy="64" r="13" fill="#1a1a18"/><circle cx="54"  cy="64" r="7" fill="#555"/>
    <circle cx="146" cy="64" r="13" fill="#1a1a18"/><circle cx="146" cy="64" r="7" fill="#555"/>
    <rect x="50"  y="18" width="42" height="13" rx="3" fill="rgba(255,255,255,0.22)"/>
    <rect x="108" y="18" width="42" height="13" rx="3" fill="rgba(255,255,255,0.22)"/>
    <rect x="170" y="33" width="14" height="8"  rx="2" fill="#FAC775" opacity=".7"/>
    <rect x="16"  y="33" width="14" height="8"  rx="2" fill="#FAC775" opacity=".7"/>
  </svg>`;
}

function carSVGLarge(c1) {
  return `<svg width="260" height="100" viewBox="0 0 200 80" fill="none">
    <rect x="16" y="28" width="168" height="34" rx="10" fill="${c1}" opacity=".92"/>
    <rect x="46" y="14" width="108" height="22" rx="7" fill="${c1}"/>
    <circle cx="54"  cy="64" r="13" fill="#1a1a18"/><circle cx="54"  cy="64" r="7" fill="#777"/>
    <circle cx="146" cy="64" r="13" fill="#1a1a18"/><circle cx="146" cy="64" r="7" fill="#777"/>
    <rect x="50"  y="18" width="42" height="13" rx="3" fill="rgba(255,255,255,0.22)"/>
    <rect x="108" y="18" width="42" height="13" rx="3" fill="rgba(255,255,255,0.22)"/>
    <rect x="170" y="33" width="14" height="8"  rx="2" fill="#FAC775" opacity=".7"/>
    <rect x="16"  y="33" width="14" height="8"  rx="2" fill="#FAC775" opacity=".7"/>
  </svg>`;
}

/* ── Notification dot ── */
function updateNotifDot() {
  const unread = NOTIFICATIONS.filter(n => n.unread).length;
  const dot = document.getElementById('notif-dot');
  if (dot) dot.style.display = unread ? 'block' : 'none';
}

/* ── Add a notification programmatically ── */
function addNotification(msg, icon = '🔔') {
  NOTIFICATIONS.unshift({ id: Date.now(), msg, time: 'Just now', unread: true, icon });
  updateNotifDot();
}

/* ── FAQ toggle ── */
function toggleFaq(i) {
  const ans   = document.getElementById('faq-ans-' + i);
  const arrow = document.getElementById('faq-arrow-' + i);
  const open  = ans.style.display === 'block';
  ans.style.display   = open ? 'none'  : 'block';
  arrow.textContent   = open ? '+'     : '−';
}

/* ── Timers ── */
let _timerInterval = null;

function startTimers() {
  if (_timerInterval) clearInterval(_timerInterval);
  _timerInterval = setInterval(() => {
    AUCTIONS.forEach(a => {
      if (a.type === 'live' && a.timeLeft > 0) a.timeLeft--;
      const el = document.getElementById('timer-' + a.id);
      if (el) el.textContent = formatTime(a.timeLeft);
    });

    // Update detail page countdown if open
    if (typeof currentDetailId !== 'undefined' && currentDetailId) {
      const a = AUCTIONS.find(x => x.id === currentDetailId);
      if (a) {
        const t   = a.timeLeft;
        const pad = n => String(n).padStart(2, '0');
        const dh  = document.getElementById('dc-h');
        const dm  = document.getElementById('dc-m');
        const ds  = document.getElementById('dc-s');
        if (dh) { dh.textContent = pad(Math.floor(t / 3600)); dm.textContent = pad(Math.floor((t % 3600) / 60)); ds.textContent = pad(t % 60); }
      }
    }
  }, 1000);
}
