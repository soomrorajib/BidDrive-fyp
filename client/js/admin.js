/* ============================================================
   BidDrive — admin.js
   Admin panel: approvals, users, disputes, analytics
   (now backed by the real API)
============================================================ */

function adminTab(name, el) {
  document.querySelectorAll('.atab').forEach(a => a.classList.remove('on'));
  document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('on'));
  el.classList.add('on');
  const panel = document.getElementById('ap-' + name);
  if (panel) panel.classList.add('on');
}

/* ── Stats ── */
async function buildAdminStats() {
  const el = document.getElementById('admin-stat-grid');
  if (!el) return;
  let stats = { activeListings: 0, liveAuctions: 0, totalUsers: 0, openDisputes: 0 };
  try { stats = await loadAdminStats(); } catch (err) { toast(err.message, 'error'); }

  el.innerHTML = [
    { n: stats.activeListings, d: 'Active Listings', c: 'var(--brand)' },
    { n: stats.liveAuctions,   d: 'Live Auctions',   c: 'var(--red)'   },
    { n: stats.totalUsers,     d: 'Total Users',     c: 'var(--blue)'  },
    { n: stats.openDisputes,   d: 'Open Disputes',   c: 'var(--amber)' },
  ].map(s => `
    <div class="admin-stat-c">
      <div class="admin-stat-lbl">${s.d}</div>
      <div class="admin-stat-num" style="color:${s.c}">${s.n}</div>
    </div>`).join('');
}

/* ── Pending approvals ── */
async function buildAdminApprovals() {
  const el = document.getElementById('admin-approvals-list');
  if (!el) return;
  try { await loadAdminPending(); } catch (err) { toast(err.message, 'error'); return; }

  if (!ADMIN_PENDING.length) {
    el.innerHTML = `<div style="text-align:center;padding:36px;color:var(--txt3);font-size:0.85rem">No listings waiting for review.</div>`;
    return;
  }

  el.innerHTML = ADMIN_PENDING.map(p => `
    <div class="appr-item" id="appr-${p.id}">
      <div class="appr-img" style="background:${p.bg}">
        <svg width="55" height="34" viewBox="0 0 200 80" fill="none">
          <rect x="20" y="28" width="160" height="30" rx="8" fill="${p.color}" opacity=".85"/>
          <circle cx="55"  cy="60" r="11" fill="#1a1a18"/>
          <circle cx="145" cy="60" r="11" fill="#1a1a18"/>
        </svg>
      </div>
      <div class="appr-info">
        <div class="appr-name">${p.make} ${p.model}</div>
        <div class="appr-meta">Seller: ${p.seller}<br>Starting Bid: PKR ${fmt(p.price)}</div>
        <div class="appr-acts">
          <button class="btn btn-green btn-sm"  onclick="approveItem('${p.id}')">Approve</button>
          <button class="btn btn-danger btn-sm" onclick="rejectItem('${p.id}')">Reject</button>
          <button class="btn btn-gray btn-sm"   onclick="openDocumentReview('${p.id}')">View Docs</button>
        </div>
      </div>
    </div>`).join('');

  const approvedEl = document.getElementById('admin-approved-list');
  if (approvedEl) approvedEl.innerHTML = `<div style="text-align:center;padding:36px;color:var(--txt3);font-size:0.85rem">Recently approved listings appear here.</div>`;
}

async function approveItem(id) {
  try {
    await api('/admin/listings/' + id + '/approve', { method: 'POST', body: JSON.stringify({}) });
    const row = document.getElementById('appr-' + id);
    if (row) { row.style.opacity = '0.4'; row.style.pointerEvents = 'none'; }
    const approvedEl = document.getElementById('admin-approved-list');
    if (approvedEl) approvedEl.innerHTML = `<div style="padding:14px;background:var(--gbg);border-radius:var(--rs);font-size:0.85rem;color:var(--green)">✅ Listing approved and published successfully.</div>`;
    toast('Listing approved and published!', 'success');
    buildAdminStats();
  } catch (err) {
    toast(err.message || 'Could not approve listing.', 'error');
  }
}

async function rejectItem(id) {
  try {
    await api('/admin/listings/' + id + '/reject', { method: 'POST', body: JSON.stringify({}) });
    const row = document.getElementById('appr-' + id);
    if (row) { row.style.opacity = '0.35'; row.style.pointerEvents = 'none'; }
    toast('Listing rejected. Seller has been notified.', 'info');
  } catch (err) {
    toast(err.message || 'Could not reject listing.', 'error');
  }
}

/* ── Users table ── */
async function buildAdminUsers() {
  const el = document.getElementById('admin-users-table');
  if (!el) return;
  try { await loadAdminUsers(); } catch (err) { toast(err.message, 'error'); return; }

  el.innerHTML = `
    <thead><tr>
      <th>Name</th><th>Email</th><th>Role</th>
      <th>Status</th><th>Listings</th><th>Joined</th><th></th>
    </tr></thead>
    <tbody>${USERS_DB.map(u => `
      <tr>
        <td><strong style="color:var(--txt)">${u.name}</strong></td>
        <td style="color:var(--txt3);font-size:0.8rem">${u.email}</td>
        <td style="text-transform:capitalize">${u.role}</td>
        <td><span class="badge ${u.status === 'verified' ? 'badge-verified' : 'badge-pending'}">${u.status}</span></td>
        <td>${u.listings || 0}</td>
        <td style="color:var(--txt3)">${u.joined || '—'}</td>
        <td><button class="btn btn-gray btn-sm" onclick="toast('Opening user profile…','info')">View</button></td>
      </tr>`).join('')}
    </tbody>`;
}

function filterUsers(q) {
  const rows = document.querySelectorAll('#admin-users-table tbody tr');
  rows.forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(q.toLowerCase()) ? '' : 'none';
  });
}

/* ── Disputes ── */
async function buildAdminDisputes() {
  const el = document.getElementById('admin-disputes-list');
  if (!el) return;
  try { await loadAdminDisputes(); } catch (err) { toast(err.message, 'error'); return; }

  if (!ADMIN_DISPUTES.length) {
    el.innerHTML = `<div style="text-align:center;padding:36px;color:var(--txt3);font-size:0.85rem">No disputes filed.</div>`;
    return;
  }

  el.innerHTML = ADMIN_DISPUTES.map((d, i) => `
    <div class="dispute-item" id="dispute-${i}">
      <div class="dispute-head">
        <div class="dispute-title">${d.id} — ${d.vehicle}</div>
        <span class="badge ${d.status === 'Resolved' ? 'badge-buynow' : d.status === 'Open' ? 'badge-live' : 'badge-pending'}">${d.status}</span>
      </div>
      <div class="dispute-meta">Buyer: ${d.buyer} · Seller: ${d.seller} · Filed: ${d.date}</div>
      <div class="dispute-issue">Issue: ${d.issue}</div>
      <div class="dispute-acts" id="dispute-acts-${i}">
        ${d.status !== 'Resolved' ? `
          <button class="btn btn-green btn-sm" onclick="resolveDispute(${i})">Mark Resolved</button>
          <button class="btn btn-gray btn-sm"  onclick="toast('Opening dispute details…','info')">Details</button>
        ` : '<span style="font-size:0.8rem;color:var(--green)">✅ Resolved</span>'}
      </div>
    </div>`).join('');
}

async function resolveDispute(i) {
  const d = ADMIN_DISPUTES[i];
  try {
    await api('/admin/disputes/' + d._mongoId + '/resolve', { method: 'POST', body: JSON.stringify({}) });
    const acts  = document.getElementById('dispute-acts-' + i);
    const badge = document.querySelector('#dispute-' + i + ' .badge');
    if (badge) { badge.textContent = 'Resolved'; badge.className = 'badge badge-buynow'; }
    if (acts)  acts.innerHTML = '<span style="font-size:0.8rem;color:var(--green)">✅ Resolved</span>';
    toast('Dispute resolved. Both parties notified.', 'success');
  } catch (err) {
    toast(err.message || 'Could not resolve dispute.', 'error');
  }
}

/* ── Analytics (still illustrative — no dedicated analytics endpoint yet;
     see README follow-ups. Wiring real revenue/bid-rate aggregation is a
     good next-phase addition once there's enough transaction volume to chart) ── */
function buildAdminAnalytics() {
  const el = document.getElementById('admin-analytics-grid');
  if (!el) return;
  const stats = [
    { label: 'Total Revenue',       value: 'PKR 2.14B', change: '+18% vs last month', pos: true  },
    { label: 'Avg. Sale Price',     value: 'PKR 42.5L', change: '+5.2% vs last month', pos: true  },
    { label: 'Auction Success Rate',value: '87%',       change: '+3% vs last month',  pos: true  },
    { label: 'Avg. Bids / Auction', value: '14.3',      change: '−1.2 vs last month', pos: false },
    { label: 'New Users (Month)',   value: '1,247',     change: '+32% vs last month', pos: true  },
    { label: 'Active Listings',     value: '47',        change: '+8 this week',        pos: true  },
  ];
  el.innerHTML = stats.map(s => `
    <div class="analytic-c">
      <div class="analytic-lbl">${s.label}</div>
      <div class="analytic-val">${s.value}</div>
      <div class="analytic-chg ${s.pos ? 'pos' : 'neg'}">${s.change}</div>
      <div class="progress-wrap"><div class="progress-bar" style="width:${Math.floor(Math.random() * 40) + 50}%"></div></div>
    </div>`).join('');
}

/* ── Admin document review viewer ── */
function openDocumentReview(id) {
  const item = ADMIN_PENDING.find(x => x.id === id) || ADMIN_PENDING[0];
  const body = document.getElementById('docs-modal-body');
  const title = document.getElementById('docs-modal-title');
  if (!body || !title || !item) return;
  title.textContent = item.make + ' ' + item.model + ' — Document Review';
  body.innerHTML = `
    <div class="doc-grid">
      ${REQUIRED_DOCUMENTS.map((d, i) => `
        <div class="doc-card">
          <div class="doc-card-title">${i < 3 ? '✅' : '🕘'} ${d}</div>
          <div class="doc-card-meta">${i < 3 ? 'Submitted by seller and ready for admin verification.' : 'Optional / pending backend attachment.'}</div>
        </div>`).join('')}
    </div>
    <div class="card" style="background:var(--surf2);margin-top:12px">
      <div style="font-weight:700;font-size:.9rem;margin-bottom:6px">Admin Notes</div>
      <textarea class="form-input" placeholder="Write approval/rejection notes for seller…"></textarea>
      <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap">
        <button class="btn btn-green" onclick="closeModal('docs-modal'); approveItem('${item.id}')">Approve Listing</button>
        <button class="btn btn-danger" onclick="closeModal('docs-modal'); rejectItem('${item.id}')">Reject Listing</button>
      </div>
    </div>`;
  openModal('docs-modal');
}

/* ── All Listings — every vehicle regardless of status, with a real Delete ── */
let ALL_LISTINGS_CACHE = [];

async function buildAdminAllListings() {
  const el = document.getElementById('admin-listings-table');
  if (!el) return;
  try {
    const { vehicles } = await api('/admin/vehicles');
    ALL_LISTINGS_CACHE = vehicles;
    renderAllListingsTable(vehicles);
  } catch (err) {
    toast(err.message || 'Could not load listings.', 'error');
  }
}

function renderAllListingsTable(vehicles) {
  const el = document.getElementById('admin-listings-table');
  if (!el) return;
  if (!vehicles.length) {
    el.innerHTML = `<tbody><tr><td style="padding:20px;text-align:center;color:var(--txt3)">No listings yet.</td></tr></tbody>`;
    return;
  }
  el.innerHTML = `
    <thead><tr>
      <th>Vehicle</th><th>Seller</th><th>City</th><th>Status</th><th>Posted</th><th></th>
    </tr></thead>
    <tbody>${vehicles.map(v => `
      <tr>
        <td><strong style="color:var(--txt)">${v.make} ${v.model} ${v.year}</strong></td>
        <td style="color:var(--txt3);font-size:0.8rem">${(v.seller && v.seller.name) || '—'}</td>
        <td>${v.city}</td>
        <td><span class="badge ${
          v.status === 'approved' ? 'badge-buynow' :
          v.status === 'pending'  ? 'badge-pending' :
          v.status === 'rejected' ? 'badge-live' : 'badge-sold'
        }">${v.status}</span></td>
        <td style="color:var(--txt3)">${new Date(v.createdAt).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteListingAsAdmin('${v._id}','${(v.make + ' ' + v.model).replace(/'/g, '')}')">Delete</button></td>
      </tr>`).join('')}
    </tbody>`;
}

function filterAllListings(q) {
  const query = q.toLowerCase();
  const filtered = ALL_LISTINGS_CACHE.filter(v =>
    `${v.make} ${v.model} ${v.city} ${(v.seller && v.seller.name) || ''} ${v.status}`.toLowerCase().includes(query)
  );
  renderAllListingsTable(filtered);
}

async function deleteListingAsAdmin(vehicleId, label) {
  if (!confirm(`Permanently delete "${label}"? This removes the listing, its auction, all bids, and any uploaded photos/documents. This cannot be undone.`)) {
    return;
  }
  try {
    await api('/admin/vehicles/' + vehicleId, { method: 'DELETE' });
    toast(label + ' deleted.', 'success');
    await buildAdminAllListings();
    await buildAdminApprovals();
    buildAdminStats();
  } catch (err) {
    toast(err.message || 'Could not delete listing.', 'error');
  }
}
