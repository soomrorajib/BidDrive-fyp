/* ============================================================
   BidDrive — bidding.js
   Auction detail view, bid placement, buy-now flow
   (data now comes from the API; live bids via Socket.IO)
============================================================ */

let currentDetailId  = null;
let currentAuctionId = null; // Mongo auction id, needed for socket + REST calls
let pendingBidAmount = 0;
let pendingPreBidAmount = 0;
let _socketRoomJoined = null;

/* ── Open detail page ── */
async function openDetail(id) {
  currentDetailId = id;
  showPage('detail');

  const wrap = document.getElementById('page-detail');
  wrap.innerHTML = '<div style="padding:60px;text-align:center;color:var(--txt3)">Loading vehicle…</div>';

  try {
    const a = await loadVehicleDetail(id);
    currentAuctionId = a.auctionId;
    renderDetailPage(a);
  } catch (err) {
    wrap.innerHTML = `<div style="padding:60px;text-align:center;color:var(--red)">Could not load this vehicle. ${err.message || ''}</div>`;
    return;
  }

  // Socket.IO join is best-effort and kept separate from the data fetch above —
  // if the live-bid connection fails (e.g. socket.io CDN blocked, backend socket
  // down), the page still shows correctly with static data; only real-time
  // updates are unavailable until the connection recovers.
  try {
    joinAuctionRoom(currentAuctionId);
  } catch (err) {
    console.warn('Live bidding connection unavailable:', err.message);
  }
}

/* ── Socket.IO: join room + listen for live bid updates on this auction ── */
function joinAuctionRoom(auctionId) {
  if (!auctionId) return;
  const socket = getSocket();

  if (_socketRoomJoined && _socketRoomJoined !== auctionId) {
    socket.emit('leave-auction', { auctionId: _socketRoomJoined });
  }
  _socketRoomJoined = auctionId;
  socket.emit('join-auction', { auctionId });

  socket.off('bid-update');
  socket.on('bid-update', (payload) => {
    if (payload.auctionId !== currentAuctionId) return;
    const a = AUCTIONS.find(x => x.auctionId === currentAuctionId);
    if (!a) return;
    a.currentBid = payload.currentBid;
    a.bids = payload.bidCount;
    a.bidHistory.unshift({
      user: payload.bidderName, init: payload.bidderName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
      amt: payload.currentBid, time: 'Just now',
    });
    renderDetailPage(a);
    buildAuctionGrid(AUCTIONS);
    if (!currentUser || payload.bidderName !== currentUser.name) {
      toast(payload.bidderName + ' just bid PKR ' + fmt(payload.currentBid), 'info');
    }
  });

  socket.off('auction-extended');
  socket.on('auction-extended', (payload) => {
    if (payload.auctionId !== currentAuctionId) return;
    toast('⏱ Auction extended — a bid landed in the final seconds!', 'warning');
  });

  socket.off('bid-error');
  socket.on('bid-error', (payload) => {
    toast(payload.message || 'Could not place bid.', 'error');
  });
}

function renderDetailPage(a) {
  const wrap = document.getElementById('page-detail');
  const isLive    = a.type === 'live';
  const isUpcoming = a.type === 'upcoming';
  const isBuyOnly = a.listingType === 'buynow';

  const minNext = a.currentBid + (a.increment || 50000);

  wrap.innerHTML = `
    <div class="detail-wrap">
      <div class="back-link" onclick="showPage('home')">← Back to Auctions</div>
      <div class="detail-grid">

        <!-- LEFT: Images + specs -->
        <div>
          <div class="card" style="padding:0;overflow:hidden">
            <div class="img-main" id="detail-main-img" style="background:${a.bg}">
              ${a.photos && a.photos.length
                ? `<img src="${a.photos[0]}" alt="${a.make} ${a.model}" style="width:100%;height:100%;object-fit:cover">`
                : carSVGLarge(a.colors[0])}
            </div>
            <div class="img-thumbs">
              ${a.photos && a.photos.length
                ? a.photos.map((p, i) => `
                    <div class="thumb ${i === 0 ? 'on' : ''}" onclick="selectPhotoThumb(this,'${p}')">
                      <img src="${p}" style="width:46px;height:30px;object-fit:cover;border-radius:4px">
                    </div>`).join('')
                : a.colors.map((c, i) => `
                    <div class="thumb ${i === 0 ? 'on' : ''}" onclick="selectThumb(this,'${c}')">
                      <svg width="46" height="30" viewBox="0 0 200 80" fill="none">
                        <rect x="20" y="28" width="160" height="32" rx="8" fill="${c}"/>
                      </svg>
                    </div>`).join('')}
            </div>
          </div>

          <div class="card">
            <h3 style="font-family:var(--ff);font-weight:700;font-size:0.75rem;color:var(--txt3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:14px">Specifications</h3>
            <div class="specs-grid">
              ${[['Make', a.make], ['Model', a.model], ['Year', a.year], ['Mileage', fmt(a.mileage) + ' km'],
                 ['Engine', a.engine || '—'], ['Transmission', a.trans], ['Fuel Type', a.fuel], ['Color', a.color],
                 ['City', a.city], ['Condition', a.condition + ' ✅']
                ].map(([l, v]) => `<div class="spec-i"><div class="spec-lbl">${l}</div><div class="spec-val">${v}</div></div>`).join('')}
            </div>
          </div>

          <div class="card">
            <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem;margin-bottom:12px">Description</h3>
            <p style="font-size:0.875rem;color:var(--txt2);line-height:1.7">${a.desc}</p>
          </div>

          <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div>
                <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem;margin-bottom:4px">Verified Inspection Report</h3>
                <p style="font-size:0.82rem;color:var(--txt2)">Engine, body, accident history and documents reviewed for buyer trust.</p>
              </div>
              <button class="btn btn-gray btn-sm" onclick="openInspectionReport('${a.id}')">View Report</button>
            </div>
          </div>

          <div class="card">
            <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem;margin-bottom:12px">Seller Information</h3>
            <div class="seller-box">
              <div class="seller-av">${a.seller.initials}</div>
              <div>
                <div style="font-weight:600;font-size:0.9rem">${a.seller.name}</div>
                <div style="font-size:0.78rem;color:var(--green);margin-top:3px">
                  ${a.seller.verified ? '✅ Verified' : 'Unverified'} · ${a.seller.rating}★ · ${a.seller.sales} sales
                </div>
              </div>
            </div>
            <div class="trust-row" style="margin-top:12px">
              <span>✅ Identity Verified</span>
              <span>📋 Inspection Report Available</span>
              <span>🔒 Secure Escrow</span>
            </div>
          </div>
        </div>

        <!-- RIGHT: Bid panel -->
        <div class="bid-panel">

          <!-- Status + countdown -->
          <div class="card">
            <div class="live-row">
              <div class="live-dot" style="background:${isLive ? 'var(--red)' : isUpcoming ? 'var(--amber)' : 'var(--green)'}"></div>
              <span style="font-size:0.82rem;font-weight:600;color:${isLive ? 'var(--red)' : isUpcoming ? 'var(--amber)' : 'var(--green)'}">
                ${isLive ? 'Live Auction' : isUpcoming ? 'Upcoming Auction' : 'Fixed Price'}
              </span>
            </div>
            <div style="font-family:var(--ff);font-size:1.45rem;font-weight:800;margin-bottom:4px">${a.make} ${a.model} ${a.variant}</div>
            <div style="font-size:0.82rem;color:var(--txt2);margin-bottom:12px">${a.year} · ${a.trans} · ${a.city} · ${Math.round(a.mileage / 1000)},000 km</div>

            <div class="countdown">
              <div class="cu"><div class="cu-num" id="dc-h">${String(Math.floor(a.timeLeft / 3600)).padStart(2,'0')}</div><div class="cu-lbl">Hours</div></div>
              <div class="cu"><div class="cu-num" id="dc-m">${String(Math.floor((a.timeLeft % 3600) / 60)).padStart(2,'0')}</div><div class="cu-lbl">Mins</div></div>
              <div class="cu"><div class="cu-num" id="dc-s">${String(a.timeLeft % 60).padStart(2,'0')}</div><div class="cu-lbl">Secs</div></div>
            </div>

            <div class="cur-bid-row">
              <span class="curr">PKR</span>
              <span class="amt" id="detail-cur-bid">${fmt(a.currentBid)}</span>
            </div>
            <div style="font-size:0.75rem;color:var(--txt3);margin-bottom:10px">${a.bids} bids · Min. increment: PKR ${fmt(a.increment || 50000)}</div>

            <!-- Bid input (live auctions) -->
            ${(isLive && !isBuyOnly) ? `
            <div class="bid-input-row">
              <input class="bid-input" id="bid-amount-input" type="number"
                     placeholder="PKR ${fmt(minNext)} or more">
              <button class="btn btn-brand" onclick="submitBid()">Bid Now</button>
            </div>
            <div style="font-size:0.73rem;color:var(--txt3);margin-top:4px">Min bid: PKR ${fmt(minNext)}</div>
            ` : ''}

            <!-- Buy It Now button -->
            ${a.buyNow ? `
            <button class="btn btn-green btn-block" style="margin-top:10px" onclick="submitBuyNow()">
              Buy It Now — PKR ${fmt(a.buyNow)}
            </button>
            ` : ''}

            <!-- Upcoming: pre-bid + reminder -->
            ${isUpcoming ? `
            <div class="prebid-panel">
              <div style="font-weight:700;font-size:0.86rem;margin-bottom:5px;color:var(--amber)">Pre-Bidding Available</div>
              <div style="font-size:0.78rem;color:var(--txt2);margin-bottom:10px">Place an advance bid before the auction starts.</div>
              <input class="form-input" id="prebid-amount-input" type="number" min="${minNext}" value="${minNext}" style="margin-bottom:8px">
              <button class="btn btn-brand btn-block" onclick="submitPreBid()">Place Pre-Bid</button>
            </div>
            <button class="btn btn-gray btn-block" onclick="toast('Reminder set! You will be notified when auction starts.','success')">
              🔔 Set Reminder
            </button>
            ` : ''}

            <div style="display:flex;gap:10px;margin-top:12px">
              <button class="btn btn-gray btn-block" onclick="toggleWatchlistDetail()" style="flex:1;font-size:0.8rem">♡ Watchlist</button>
              <button class="btn btn-gray btn-block" onclick="shareAuction()"           style="flex:1;font-size:0.8rem">↗ Share</button>
            </div>
          </div>

          <!-- Bid history -->
          <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
              <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem">Bid History</h3>
              <span style="font-size:0.75rem;color:var(--txt3)">${a.bids} bids</span>
            </div>
            <div class="bids-list">
              ${a.bidHistory.length
                ? a.bidHistory.map((b, i) => `
                    <div class="bid-row">
                      <div class="bidder-av" style="background:${['#E6F1FB','#FAEEDA','#EEEDFE','#FCEBEB'][i % 4]};color:${['#185FA5','#BA7517','#534AB7','#A32D2D'][i % 4]}">${b.init}</div>
                      <div class="bid-row-info">
                        <div class="bid-row-name">${b.user} ***</div>
                        <div class="bid-row-time">${b.time}</div>
                      </div>
                      <div class="bid-row-amt">PKR ${fmt(b.amt)}</div>
                    </div>`).join('')
                : '<div style="text-align:center;padding:20px;color:var(--txt3);font-size:0.85rem">No bids yet. Be the first!</div>'
              }
            </div>
          </div>

          <!-- Trust badges -->
          <div class="card" style="background:var(--surf2)">
            <div class="trust-row">
              <span>🔒 Escrow Protected</span>
              <span>✅ Verified Listing</span>
              <span>📋 Report Included</span>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}

function selectThumb(el, color) {
  document.querySelectorAll('.thumb').forEach(t => t.classList.remove('on'));
  el.classList.add('on');
}

function selectPhotoThumb(el, url) {
  document.querySelectorAll('.thumb').forEach(t => t.classList.remove('on'));
  el.classList.add('on');
  const mainImg = document.getElementById('detail-main-img');
  if (mainImg) mainImg.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover">`;
}

/* ── Submit bid (validates locally, then sends over Socket.IO for real-time broadcast) ── */
function submitBid() {
  if (!currentUser) { toast('Please sign in to place a bid', 'info'); showPage('login'); return; }
  const a      = AUCTIONS.find(x => x.id === currentDetailId);
  const amount = parseInt(document.getElementById('bid-amount-input').value) || 0;
  const minBid = a.currentBid + (a.increment || 50000);

  if (amount < minBid) { toast('Minimum bid is PKR ' + fmt(minBid), 'error'); return; }

  pendingBidAmount = amount;
  document.getElementById('modal-vehicle-name').textContent = a.make + ' ' + a.model + ' ' + a.variant;
  document.getElementById('modal-bid-amount').textContent   = 'PKR ' + fmt(amount);
  openModal('bid-modal');
}

function confirmBid() {
  closeModal('bid-modal');
  if (!currentAuctionId) { toast('This listing has no active auction.', 'error'); return; }

  try {
    const socket = getSocket();
    socket.emit('place-bid', {
      auctionId: currentAuctionId,
      amount: pendingBidAmount,
      token: getToken(),
    });
    // The 'bid-update' listener (joinAuctionRoom) handles re-rendering once the
    // server confirms and broadcasts the new state — no optimistic local update,
    // so every viewer (including this tab) sees the authoritative server result.
    toast('Bid submitted…', 'info');
  } catch (err) {
    toast(err.message || 'Could not connect for live bidding.', 'error');
  }
}

/* ── Buy It Now ── */
function submitBuyNow() {
  if (!currentUser) { toast('Please sign in to purchase', 'info'); showPage('login'); return; }
  const a = AUCTIONS.find(x => x.id === currentDetailId);
  if (!a.buyNow) return;
  document.getElementById('modal-buynow-vehicle').textContent = a.make + ' ' + a.model + ' ' + a.variant;
  document.getElementById('modal-buynow-price').textContent   = 'PKR ' + fmt(a.buyNow);
  openModal('buynow-modal');
}

async function confirmBuyNow() {
  closeModal('buynow-modal');
  if (!currentAuctionId) { toast('This listing has no active auction.', 'error'); return; }

  try {
    await api('/auctions/' + currentAuctionId + '/buy-now', { method: 'POST' });
    toast('Purchase confirmed! Escrow initiated. Seller will contact you shortly.', 'success');
    await openDetail(currentDetailId); // refresh state from server
    buildAuctionGrid(AUCTIONS);
  } catch (err) {
    toast(err.message || 'Purchase failed.', 'error');
  }
}

/* ── Pre-bidding for upcoming auctions ── */
function submitPreBid() {
  if (!currentUser) { toast('Please sign in to place a pre-bid', 'info'); showPage('login'); return; }
  const a = AUCTIONS.find(x => x.id === currentDetailId);
  const amount = parseInt(document.getElementById('prebid-amount-input')?.value) || 0;
  const minBid = a.currentBid + (a.increment || 50000);
  if (amount < minBid) { toast('Minimum pre-bid is PKR ' + fmt(minBid), 'error'); return; }
  pendingPreBidAmount = amount;
  document.getElementById('modal-prebid-vehicle').textContent = a.make + ' ' + a.model + ' ' + a.variant;
  document.getElementById('modal-prebid-amount').textContent = 'PKR ' + fmt(amount);
  openModal('prebid-modal');
}

async function confirmPreBid() {
  closeModal('prebid-modal');
  if (!currentAuctionId) { toast('This listing has no active auction.', 'error'); return; }

  try {
    await api('/auctions/' + currentAuctionId + '/prebid', {
      method: 'POST',
      body: JSON.stringify({ amount: pendingPreBidAmount }),
    });
    toast('Pre-bid saved! It will activate when auction starts.', 'success');
    const a = AUCTIONS.find(x => x.id === currentDetailId);
    addNotification('Your pre-bid of PKR ' + fmt(pendingPreBidAmount) + ' for ' + a.make + ' ' + a.model + ' is scheduled.');
  } catch (err) {
    toast(err.message || 'Could not save pre-bid.', 'error');
  }
}

/* ── Inspection report viewer (still reads the local mock report content —
     matches the proposal's "optional inspection report" field; wiring real
     admin-entered reports is a small follow-up once the admin UI collects them) ── */
function openInspectionReport(id) {
  const a = AUCTIONS.find(x => x.id === id);
  const r = INSPECTION_REPORTS[id] || { score: 84, engine: 'Good', body: 'Reviewed', documents: 'Submitted', accident: 'Not reported', remarks: 'Admin will verify full inspection details before final approval.' };
  const body = document.getElementById('inspection-modal-body');
  if (!body) return;
  body.innerHTML = `
    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:14px">
      <div class="report-score">${r.score}%</div>
      <div>
        <div style="font-family:var(--ff);font-weight:800;font-size:1.15rem">${a.make} ${a.model} ${a.variant}</div>
        <div style="font-size:.82rem;color:var(--txt2)">${a.year} · ${a.city} · ${fmt(a.mileage)} km</div>
        <span class="badge badge-verified" style="margin-top:8px">Admin Reviewed</span>
      </div>
    </div>
    <div class="report-grid">
      ${[['Engine', r.engine], ['Body Condition', r.body], ['Documents', r.documents], ['Accident History', r.accident]].map(([l,v]) => `
        <div class="report-item"><div class="report-label">${l}</div><div class="report-value">${v}</div></div>`).join('')}
    </div>
    <div class="card" style="background:var(--surf2);margin-top:14px">
      <div style="font-weight:700;font-size:.9rem;margin-bottom:5px">Inspector Remarks</div>
      <p style="font-size:.84rem;color:var(--txt2);line-height:1.7">${r.remarks}</p>
    </div>`;
  openModal('inspection-modal');
}
