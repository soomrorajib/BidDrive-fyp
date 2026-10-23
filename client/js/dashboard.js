/* ============================================================
   BidDrive — dashboard.js
   Seller dashboard: overview, listings, bids, transactions,
   list-vehicle form, profile settings
   (now backed by the real API)
============================================================ */

let myVehiclesCache = [];

/* ── Switch sidebar sections ── */
function dashSection(name, el) {
  document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('on'));
  document.querySelectorAll('.sb-link').forEach(l => l.classList.remove('on'));
  const sec = document.getElementById('ds-' + name);
  if (sec) sec.classList.add('on');
  if (el)  el.classList.add('on');
}

/* ── Refresh all dashboard data from the API ── */
async function refreshDashboard() {
  try {
    myVehiclesCache = await loadMyVehicles();
  } catch (err) {
    myVehiclesCache = [];
  }
  try { await loadMyBids(); } catch (err) { /* buyer with no bids yet */ }
  try { await loadMyTransactions(); } catch (err) { /* no transactions yet */ }

  buildOverviewStats();

  // Map my listings into the flat card shape the table renderer expects,
  // matching against live auction data already sitting in AUCTIONS when present.
  const myListingCards = myVehiclesCache.map(v => {
    const live = AUCTIONS.find(a => a.id === v._id);
    return live || {
      id: v._id, make: v.make, model: v.model, year: v.year,
      listingType: v.listingType, currentBid: 0, bids: 0,
      type: v.status === 'approved' ? 'live' : v.status, city: v.city,
    };
  });

  buildListingsTable('overview-table', myListingCards.slice(0, 4));
  buildListingsTable('listings-full-table', myListingCards);
  buildMyBidsTable('mybids-table2');
  buildMyBidsTable('mybids-full-table');
  buildTransactionsTable();
  buildEscrowTracker();
}

/* ── Stats ── */
function buildOverviewStats() {
  const el = document.getElementById('overview-stats');
  if (!el) return;
  const active = myVehiclesCache.filter(v => v.status === 'approved').length;
  const sold = myVehiclesCache.filter(v => v.status === 'sold').length;
  const totalBids = AUCTIONS.filter(a => myVehiclesCache.some(v => v._id === a.id)).reduce((s, a) => s + (a.bids || 0), 0);
  const earned = TRANSACTIONS.filter(t => t.type === 'Sold').reduce((s, t) => s + (t.amount || 0), 0);

  el.innerHTML = [
    { n: active,                    d: 'Active Listings',    bg: '#FAECE7', c: '#D85A30' },
    { n: totalBids,                 d: 'Total Bids Received', bg: '#EAF3DE', c: '#3B6D11' },
    { n: sold,                      d: 'Vehicles Sold',      bg: '#E6F1FB', c: '#185FA5' },
    { n: earned ? fmt(earned) : 0,  d: 'Earned (PKR)',       bg: '#FAEEDA', c: '#BA7517' },
  ].map(s => `
    <div class="stat-card">
      <div class="stat-icon" style="background:${s.bg};color:${s.c}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="${s.c}" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
        </svg>
      </div>
      <div class="stat-num">${s.n}</div>
      <div class="stat-desc">${s.d}</div>
    </div>`).join('');
}

/* ── Listings table ── */
function buildListingsTable(id, data) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!data.length) {
    el.innerHTML = `<tbody><tr><td style="padding:20px;text-align:center;color:var(--txt3)">No listings yet. Post your first vehicle →</td></tr></tbody>`;
    return;
  }
  el.innerHTML = `
    <thead><tr>
      <th>Vehicle</th><th>Type</th><th>Current Bid</th><th>Bids</th>
      <th>Status</th><th>City</th><th></th>
    </tr></thead>
    <tbody>${data.map(a => `
      <tr>
        <td><strong style="color:var(--txt)">${a.make} ${a.model} ${a.year}</strong></td>
        <td style="text-transform:capitalize">${a.listingType || '—'}</td>
        <td style="font-weight:600;color:var(--brand)">${a.currentBid ? 'PKR ' + fmt(a.currentBid) : '—'}</td>
        <td>${a.bids || 0}</td>
        <td><span class="badge ${a.type === 'live' ? 'badge-live' : a.type === 'upcoming' ? 'badge-upcoming' : a.type === 'pending' ? 'badge-pending' : 'badge-buynow'}">
          ${a.type === 'live' ? 'Live' : a.type === 'upcoming' ? 'Upcoming' : a.type === 'pending' ? 'Pending Review' : 'Active'}
        </span></td>
        <td>${a.city || '—'}</td>
        <td style="display:flex;gap:8px">
          ${a.auctionId ? `<button onclick="openDetail('${a.id}')" style="background:none;border:none;color:var(--brand);cursor:pointer;font-size:0.8rem;font-weight:500">View →</button>` : '<span style="color:var(--txt3);font-size:0.78rem">Awaiting approval</span>'}
          <button class="btn btn-gray btn-sm" onclick="openMediaManager('${a.id}','${(a.make||'').replace(/'/g,'')} ${(a.model||'').replace(/'/g,'')}')">Media</button>
        </td>
      </tr>`).join('')}
    </tbody>`;
}

/* ── My bids table ── */
function buildMyBidsTable(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!BIDS_PLACED.length) {
    el.innerHTML = `<tbody><tr><td style="padding:20px;text-align:center;color:var(--txt3)">You haven't placed any bids yet.</td></tr></tbody>`;
    return;
  }
  el.innerHTML = `
    <thead><tr>
      <th>Vehicle</th><th>My Bid</th><th>Current Bid</th>
      <th>Status</th><th>Time Left</th><th></th>
    </tr></thead>
    <tbody>${BIDS_PLACED.map(b => {
      const a = AUCTIONS.find(x => x.id === b.auctionId);
      if (!a) return '';
      const status = b.status === 'leading' ? 'Leading' : 'Outbid';
      return `<tr>
        <td><strong style="color:var(--txt)">${a.make} ${a.model}</strong></td>
        <td>PKR ${fmt(b.amount)}</td>
        <td style="font-weight:600;color:var(--brand)">PKR ${fmt(a.currentBid)}</td>
        <td><span class="badge ${status === 'Leading' ? 'badge-buynow' : 'badge-live'}">${status}</span></td>
        <td>${formatTime(a.timeLeft)}</td>
        <td><button onclick="openDetail('${a.id}')" style="background:none;border:none;color:var(--brand);cursor:pointer;font-size:0.8rem;font-weight:500">Bid →</button></td>
      </tr>`;
    }).join('')}
    </tbody>`;
}

/* ── Transactions table ── */
function buildTransactionsTable() {
  const el = document.getElementById('transactions-table');
  if (!el) return;
  if (!TRANSACTIONS.length) {
    el.innerHTML = `<tbody><tr><td style="padding:20px;text-align:center;color:var(--txt3)">No transactions yet.</td></tr></tbody>`;
    return;
  }
  el.innerHTML = `
    <thead><tr>
      <th>ID</th><th>Vehicle</th><th>Type</th><th>Amount (PKR)</th><th>Status</th><th>Date</th>
    </tr></thead>
    <tbody>${TRANSACTIONS.map(t => `
      <tr>
        <td style="font-family:monospace;font-size:0.78rem;color:var(--txt3)">${t.id}</td>
        <td><strong style="color:var(--txt)">${t.vehicle}</strong></td>
        <td>${t.type}</td>
        <td style="font-weight:600">PKR ${fmt(t.amount)}</td>
        <td><span class="badge ${t.status === 'Completed' ? 'badge-buynow' : 'badge-approved'}">${t.status}</span></td>
        <td style="color:var(--txt3)">${t.date}</td>
      </tr>`).join('')}
    </tbody>`;
}

/* ── List vehicle multi-step form ── */
function listStep(n) {
  [1, 2, 3, 4].forEach(i => {
    const step = document.getElementById('list-step' + i);
    const tab  = document.getElementById('step' + i + '-tab');
    if (step) step.style.display = i === n ? 'block' : 'none';
    if (tab)  tab.classList.toggle('on', i === n);
  });
  if (n === 4) { buildChecklist(); buildRequiredDocsPreview(); }
}

function toggleListingType() {
  const v     = document.getElementById('lv-type')?.value || '';
  const buyG  = document.getElementById('buynow-price-grp');
  const durG  = document.getElementById('auction-dur-grp');
  if (buyG) buyG.style.display = (v === 'buynow' || v === 'both') ? 'grid' : 'none';
  if (durG) durG.style.display = v === 'buynow' ? 'none' : 'block';
}

function buildChecklist() {
  const items = [
    ['lv-make',      'Vehicle make selected'],
    ['lv-model',     'Model entered'],
    ['lv-year',      'Year selected'],
    ['lv-mileage',   'Mileage entered'],
    ['lv-city',      'City selected'],
    ['lv-desc',      'Description written'],
    ['lv-start-bid', 'Starting bid set'],
    ['lv-photos', 'Vehicle photos selected'],
    ['lv-cnic-doc', 'Seller CNIC attached'],
    ['lv-reg-doc', 'Registration book attached'],
  ];
  const el = document.getElementById('checklist');
  if (!el) return;
  el.innerHTML = items.map(([id, label]) => {
    const done = document.getElementById(id)?.value?.trim();
    return `<div style="padding:3px 0">${done ? '✅' : '⬜'} ${label}</div>`;
  }).join('');
}

/**
 * Submits the listing to the real backend, then uploads any selected photos
 * as real files (multipart/form-data) — saved on the server under
 * /uploads/vehicles and shown as the listing's actual images.
 * CNIC/registration book uploads remain a documented follow-up (see README);
 * only vehicle photos are wired to real storage for now.
 * The auction itself only goes live once admin approves the listing.
 */
async function submitListing() {
  const required = {
    'lv-make': 'vehicle make', 'lv-model': 'model name', 'lv-year': 'year',
    'lv-mileage': 'mileage', 'lv-city': 'city', 'lv-desc': 'description', 'lv-start-bid': 'starting bid',
    'lv-photos': 'vehicle photos', 'lv-cnic-doc': 'seller CNIC document', 'lv-reg-doc': 'registration book'
  };
  for (const [id, label] of Object.entries(required)) {
    if (!document.getElementById(id)?.value?.trim()) {
      toast('Please enter the ' + label, 'error');
      listStep(id === 'lv-start-bid' ? 2 : 1);
      return;
    }
  }

  const make  = document.getElementById('lv-make').value;
  const model = document.getElementById('lv-model').value;
  const year  = parseInt(document.getElementById('lv-year').value);

  try {
    const { vehicle } = await api('/vehicles', {
      method: 'POST',
      body: JSON.stringify({
        make, model, year,
        variant: document.getElementById('lv-variant')?.value || '',
        transmission: document.getElementById('lv-trans').value,
        fuel: document.getElementById('lv-fuel').value,
        engine: document.getElementById('lv-engine')?.value || '',
        mileage: parseInt(document.getElementById('lv-mileage').value),
        color: document.getElementById('lv-color')?.value || '',
        city: document.getElementById('lv-city').value,
        description: document.getElementById('lv-desc').value,
        condition: document.getElementById('lv-condition')?.value || 'Good',
        listingType: document.getElementById('lv-type')?.value || 'auction',
        // Auction/pricing terms from Step 2 — these create the linked Auction
        // record on the backend, which is what actually powers bidding and the
        // countdown once admin approves this listing.
        startBid: parseInt(document.getElementById('lv-start-bid')?.value) || 0,
        reservePrice: parseInt(document.getElementById('lv-reserve')?.value) || undefined,
        buyNowPrice: parseInt(document.getElementById('lv-buynow-price')?.value) || undefined,
        increment: parseInt(document.getElementById('lv-increment')?.value) || 50000,
        durationHours: parseInt(document.getElementById('lv-duration')?.value) || 24,
      }),
    });

    // Upload the real photo files, if any were selected
    const photoInput = document.getElementById('lv-photos');
    if (photoInput?.files?.length) {
      const formData = new FormData();
      Array.from(photoInput.files).forEach((file) => formData.append('photos', file));
      try {
        await apiUpload('/vehicles/' + vehicle._id + '/photos', formData);
      } catch (uploadErr) {
        toast('Listing saved, but photo upload failed: ' + (uploadErr.message || ''), 'error');
      }
    }

    toast('Listing submitted! Under admin review — usually within 24 hours.', 'success');
    addNotification('Your listing "' + make + ' ' + model + ' ' + year + '" has been submitted for review.');
    await refreshDashboard();
    dashSection('listings', document.querySelector('.sb-link:nth-child(2)'));
  } catch (err) {
    toast(err.message || 'Could not submit listing.', 'error');
  }
}

/* ── Profile ── */
function buildNotifPrefs() {
  const el = document.getElementById('notif-prefs');
  if (!el) return;
  const prefs = [
    'Outbid alerts', 'Auction ending reminders', 'New listing in watchlist',
    'Offer accepted', 'Payment notifications', 'Admin messages'
  ];
  el.innerHTML = prefs.map(p => `
    <div class="notif-pref-row">
      <span>${p}</span>
      <input type="checkbox" checked>
    </div>`).join('');
}

/* ── Mock uploads (real cloud storage upload is a documented follow-up — see README) ── */
function mockUploadStatus(input, statusId) {
  const status = document.getElementById(statusId);
  if (!status) return;
  const count = input.files ? input.files.length : 0;
  status.style.display = count ? 'block' : 'none';
  status.textContent = count ? `✅ ${count} file${count > 1 ? 's' : ''} selected for backend upload` : '';
}

function buildRequiredDocsPreview() {
  const el = document.getElementById('required-docs-preview');
  if (!el) return;
  const states = [
    ['Vehicle Photos', document.getElementById('lv-photos')?.files?.length],
    ['Seller CNIC', document.getElementById('lv-cnic-doc')?.files?.length],
    ['Registration Book', document.getElementById('lv-reg-doc')?.files?.length],
    ['Inspection Report', document.getElementById('lv-inspection-doc')?.files?.length],
  ];
  el.innerHTML = states.map(([name, count]) => `
    <div class="doc-card">
      <div class="doc-card-title">${count ? '✅' : '⬜'} ${name}</div>
      <div class="doc-card-meta">${count ? count + ' file selected' : 'Not selected yet'}</div>
    </div>`).join('');
}

/* ── AI Price Predictor ──
   Calls the backend's heuristic price-estimation endpoint using the vehicle
   details already entered in step 1, and shows a suggested range right
   above the Starting Bid field. Purely additive — never overwrites a value
   the seller already typed unless they click "Use this price". */
async function runPricePredictor() {
  const make  = document.getElementById('lv-make')?.value;
  const model = document.getElementById('lv-model')?.value;
  const year  = document.getElementById('lv-year')?.value;

  if (!make || !model || !year) {
    toast('Fill in make, model, and year first (Step 1) to get a price estimate.', 'error');
    return;
  }

  const resultEl = document.getElementById('ai-price-result');
  resultEl.innerHTML = `<div class="ai-price-loading">Estimating…</div>`;

  try {
    const data = await api('/price-predict', {
      method: 'POST',
      body: JSON.stringify({
        make, model, year: parseInt(year),
        mileage: parseInt(document.getElementById('lv-mileage')?.value) || undefined,
        condition: document.getElementById('lv-condition')?.value || 'Good',
        transmission: document.getElementById('lv-trans')?.value || 'Manual',
      }),
    });

    resultEl.innerHTML = `
      <div class="ai-price-range">
        <div class="ai-price-item">
          <div class="ai-price-lbl">Low</div>
          <div class="ai-price-val">PKR ${fmt(data.low)}</div>
        </div>
        <div class="ai-price-item main">
          <div class="ai-price-lbl">Suggested</div>
          <div class="ai-price-val">PKR ${fmt(data.estimate)}</div>
        </div>
        <div class="ai-price-item">
          <div class="ai-price-lbl">High</div>
          <div class="ai-price-val">PKR ${fmt(data.high)}</div>
        </div>
      </div>
      <div class="ai-price-note">
        ${data.matchedModel ? 'Based on ' : 'No exact model match — rough estimate based on '}reference pricing, ${data.ageYears}-year depreciation, mileage &amp; condition.
        <button class="ai-price-use" onclick="document.getElementById('lv-start-bid').value=${data.estimate}; toast('Starting bid set from AI estimate','success')">Use this price →</button>
      </div>`;
  } catch (err) {
    resultEl.innerHTML = `<div class="ai-price-loading" style="color:var(--red)">${err.message || 'Could not generate estimate.'}</div>`;
  }
}

/* ── Escrow tracker: reflects the latest real transaction's stage when one exists ── */
function buildEscrowTracker() {
  const el = document.getElementById('escrow-tracker');
  if (!el) return;

  const latest = TRANSACTIONS[0];
  const stages = ['payment_secured', 'inspection', 'ownership_transfer', 'funds_released'];
  const stageLabels = [
    { step: 'Payment Secured', desc: 'Buyer payment is held by BidDrive escrow.' },
    { step: 'Vehicle Inspection', desc: 'Buyer reviews vehicle and documents before delivery confirmation.' },
    { step: 'Ownership Transfer', desc: 'Seller and admin complete transfer documentation.' },
    { step: 'Funds Released', desc: 'Escrow amount is released to seller after confirmation.' },
  ];
  const currentIdx = latest ? stages.indexOf(latest.escrowStage) : -1;

  const flow = stageLabels.map((s, i) => ({
    ...s,
    status: !latest ? 'pending' : i < currentIdx ? 'done' : i === currentIdx ? 'active' : 'pending',
  }));

  el.innerHTML = `<div class="escrow-timeline">${flow.map((s, i) => `
    <div class="escrow-step ${s.status}">
      <div class="escrow-dot">${s.status === 'done' ? '✓' : i + 1}</div>
      <div><div class="escrow-title">${s.step}</div><div class="escrow-desc">${s.desc}</div></div>
    </div>`).join('')}</div>`;
}

/* ============================================================
   Manage Media — attach real photos/documents to a listing you
   already own, whether it was created through the form or added
   directly (e.g. via a bulk import script).
============================================================ */
let mediaManagerVehicleId = null;

async function openMediaManager(vehicleId, label) {
  mediaManagerVehicleId = vehicleId;
  document.getElementById('media-modal-title').textContent = 'Manage Photos & Documents — ' + label;
  document.getElementById('media-photos-status').textContent = '';
  document.getElementById('media-docs-status').textContent = '';
  document.getElementById('media-photos-input').value = '';
  document.getElementById('media-cnic-input').value = '';
  document.getElementById('media-reg-input').value = '';
  document.getElementById('media-insp-input').value = '';
  openModal('media-modal');
  await refreshExistingPhotos();
}

/* Fetches the vehicle's current photos fresh from the server and renders
   them as small removable thumbnails, so you can see exactly what's live
   and clean up anything broken (e.g. a path left over from a lost upload). */
async function refreshExistingPhotos() {
  const el = document.getElementById('media-existing-photos');
  el.innerHTML = '<div style="font-size:.78rem;color:var(--txt3)">Loading…</div>';
  try {
    const { vehicle } = await api('/vehicles/' + mediaManagerVehicleId);
    if (!vehicle.photos || !vehicle.photos.length) {
      el.innerHTML = '<div style="font-size:.78rem;color:var(--txt3)">No photos uploaded yet.</div>';
      return;
    }
    el.innerHTML = vehicle.photos.map((p) => `
      <div style="position:relative;width:80px;height:60px">
        <img src="${fileUrl(p)}" style="width:100%;height:100%;object-fit:cover;border-radius:6px;border:1px solid var(--bdr)"
             onerror="this.style.opacity='0.25'; this.title='File missing on server';">
        <button onclick="removeMediaPhoto('${p.replace(/'/g, '')}')"
                style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:var(--red);color:#fff;border:none;cursor:pointer;font-size:12px;line-height:1;display:flex;align-items:center;justify-content:center"
                title="Remove this photo">×</button>
      </div>`).join('');
  } catch (err) {
    el.innerHTML = '<div style="font-size:.78rem;color:var(--red)">Could not load current photos.</div>';
  }
}

async function removeMediaPhoto(photoPath) {
  try {
    await api('/vehicles/' + mediaManagerVehicleId + '/photos', {
      method: 'DELETE',
      body: JSON.stringify({ photoPath }),
    });
    toast('Photo removed.', 'info');
    await refreshExistingPhotos();
    await loadAuctions();
    buildAuctionGrid(AUCTIONS);
  } catch (err) {
    toast(err.message || 'Could not remove photo.', 'error');
  }
}

async function submitMediaPhotos() {
  const input = document.getElementById('media-photos-input');
  const statusEl = document.getElementById('media-photos-status');
  if (!input.files.length) { statusEl.textContent = 'Choose at least one photo first.'; statusEl.style.color = 'var(--red)'; return; }

  statusEl.textContent = 'Uploading…';
  statusEl.style.color = 'var(--txt3)';
  try {
    const formData = new FormData();
    Array.from(input.files).forEach((file) => formData.append('photos', file));
    await apiUpload('/vehicles/' + mediaManagerVehicleId + '/photos', formData);
    statusEl.textContent = '✅ Photos uploaded successfully.';
    statusEl.style.color = 'var(--green)';
    toast('Photos uploaded!', 'success');
    await refreshExistingPhotos();
    await loadAuctions();
    buildAuctionGrid(AUCTIONS);
  } catch (err) {
    statusEl.textContent = err.message || 'Upload failed.';
    statusEl.style.color = 'var(--red)';
  }
}

async function submitMediaDocuments() {
  const cnic = document.getElementById('media-cnic-input').files[0];
  const reg  = document.getElementById('media-reg-input').files[0];
  const insp = document.getElementById('media-insp-input').files[0];
  const statusEl = document.getElementById('media-docs-status');

  if (!cnic && !reg && !insp) { statusEl.textContent = 'Choose at least one document first.'; statusEl.style.color = 'var(--red)'; return; }

  statusEl.textContent = 'Uploading…';
  statusEl.style.color = 'var(--txt3)';
  try {
    const formData = new FormData();
    if (cnic) formData.append('cnic', cnic);
    if (reg)  formData.append('registrationBook', reg);
    if (insp) formData.append('inspectionReport', insp);
    await apiUpload('/vehicles/' + mediaManagerVehicleId + '/documents', formData);
    statusEl.textContent = '✅ Documents uploaded successfully.';
    statusEl.style.color = 'var(--green)';
    toast('Documents uploaded!', 'success');
  } catch (err) {
    statusEl.textContent = err.message || 'Upload failed.';
    statusEl.style.color = 'var(--red)';
  }
}
