/* ============================================================
   BidDrive — auctions.js
   Auction grid rendering, search/filter, watchlist
============================================================ */

let watchlist    = [];
let activeFilter = '';

/* ── Render grid ── */
function buildAuctionGrid(list, containerId = 'auction-grid') {
  const grid  = document.getElementById(containerId);
  const noRes = document.getElementById('no-results');
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = '';
    if (noRes) noRes.style.display = 'block';
    return;
  }
  if (noRes) noRes.style.display = 'none';

  const countEl = document.getElementById('results-count');
  if (countEl) countEl.textContent = list.length + ' vehicles';
  grid.innerHTML = list.map(a => auctionCardHTML(a)).join('');
}

function auctionCardHTML(a) {
  const inWatch  = watchlist.includes(a.id);
  const isLive   = a.type === 'live';
  const isBuy    = a.listingType === 'buynow';
  const isUpcome = a.type === 'upcoming';

  const typeLabel = isBuy ? 'Buy It Now' : isLive ? 'Live' : 'Starting Soon';
  const typeClass = isBuy ? 'badge-buynow' : isLive ? 'badge-live' : 'badge-upcoming';
  const btnLabel  = isBuy ? 'Buy Now' : isLive ? 'Bid Now' : 'Notify Me';
  const btnClass  = isBuy ? 'btn-green' : isLive ? 'btn-brand' : 'btn-gray';
  const btnAction = isUpcome
    ? `event.stopPropagation();toast('Reminder set! You will be notified before auction starts.','success')`
    : `event.stopPropagation();openDetail('${a.id}')`;

  const hasPhoto = a.photos && a.photos.length > 0;

  return `
  <div class="acard tilt-3d" onclick="openDetail('${a.id}')">
    <div class="acard-img" style="background:${a.bg}">
      ${hasPhoto
        ? `<img src="${a.photos[0]}" alt="${a.make} ${a.model}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0">`
        : carSVG(a.colors[0])}
      <span class="badge ${typeClass} badge-pos">${typeLabel}</span>
      <button class="watchlist-btn ${inWatch ? 'on' : ''}"
              onclick="toggleWatchlist(event,'${a.id}')">${inWatch ? '♥' : '♡'}</button>
      ${isLive ? `<div class="timer-pill" id="timer-${a.id}">${formatTime(a.timeLeft)}</div>` : ''}
    </div>
    <div class="acard-body">
      <div class="acard-make">${a.make} · ${a.year}</div>
      <div class="acard-name">${a.model} ${a.variant}</div>
      <div class="acard-specs">
        <span class="aspec">⚙ ${a.trans}</span>
        <span class="aspec">⛽ ${a.fuel}</span>
        <span class="aspec">📍 ${a.city}</span>
        <span class="aspec">🔢 ${Math.round(a.mileage / 1000)}k km</span>
      </div>
      <div class="acard-foot">
        <div>
          <div class="bid-lbl">${isBuy ? 'Fixed Price' : 'Current Bid'}</div>
          <div class="bid-amt">PKR ${fmt(a.currentBid)}</div>
          <div class="bid-cnt">${a.bids > 0 ? a.bids + ' bids' : isBuy ? 'Instant Purchase' : 'Starting bid'}</div>
        </div>
        <button class="btn ${btnClass} btn-sm" onclick="${btnAction}">${btnLabel}</button>
      </div>
    </div>
  </div>`;
}

/* ── Filters ── */
function filterAuctions() {
  const q      = (document.getElementById('searchQ')?.value || '').toLowerCase();
  const make   = document.getElementById('filterMake')?.value  || '';
  const maxP   = parseInt(document.getElementById('filterPrice')?.value) || Infinity;

  const list = AUCTIONS.filter(a => {
    const matchQ    = !q    || (a.make + a.model + a.city + a.year).toLowerCase().includes(q);
    const matchMake = !make || a.make === make;
    const matchP    = a.currentBid <= maxP;
    const matchTag  = !activeFilter || matchTagFilter(a, activeFilter);
    return matchQ && matchMake && matchP && matchTag;
  });

  const titleEl = document.getElementById('results-title');
  if (titleEl) titleEl.textContent = (q || make || activeFilter) ? 'Search Results' : 'Live Auctions';
  buildAuctionGrid(list);
}

function matchTagFilter(a, f) {
  if (f === 'live')     return a.type === 'live';
  if (f === 'buynow')   return a.listingType === 'buynow' || a.listingType === 'both';
  if (f === 'upcoming') return a.type === 'upcoming';
  return a.city.toLowerCase() === f;
}

function setFilter(el, val) {
  document.querySelectorAll('.ftag').forEach(t => t.classList.remove('on'));
  el.classList.add('on');
  activeFilter = val;
  filterAuctions();
}

function clearSearch() {
  ['searchQ', 'filterMake', 'filterType', 'filterPrice'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  activeFilter = '';
  document.querySelectorAll('.ftag').forEach((t, i) => t.classList.toggle('on', i === 0));
  buildAuctionGrid(AUCTIONS);
  const titleEl = document.getElementById('results-title');
  if (titleEl) titleEl.textContent = 'Live Auctions';
}

/* ── Watchlist ── */
function toggleWatchlist(e, id) {
  e.stopPropagation();
  if (!currentUser) { toast('Sign in to save to watchlist', 'info'); return; }
  const idx = watchlist.indexOf(id);
  if (idx >= 0) { watchlist.splice(idx, 1); toast('Removed from watchlist', 'info'); }
  else           { watchlist.push(id);       toast('Saved to watchlist ♥', 'success'); }
  buildAuctionGrid(AUCTIONS);
}

function renderWatchlist() {
  const grid  = document.getElementById('watchlist-grid');
  const empty = document.getElementById('watchlist-empty');
  const count = document.getElementById('watchlist-count');
  if (!grid) return;

  if (!currentUser) {
    grid.innerHTML = '';
    if (empty) { empty.style.display = 'block'; empty.innerHTML = `<div class="empty-icon">🔒</div><h3>Sign in to view your watchlist</h3><p>Save vehicles you're interested in</p><button class="btn btn-brand" onclick="showPage('login')">Sign In</button>`; }
    return;
  }
  const wl = AUCTIONS.filter(a => watchlist.includes(a.id));
  if (count) count.textContent = wl.length + ' vehicles saved';
  if (!wl.length) {
    grid.innerHTML = '';
    if (empty) { empty.style.display = 'block'; }
    return;
  }
  if (empty) empty.style.display = 'none';
  grid.innerHTML = wl.map(a => auctionCardHTML(a)).join('');
}

function toggleWatchlistDetail() {
  if (!currentUser) { toast('Sign in to save to watchlist', 'info'); return; }
  const id  = currentDetailId;
  const idx = watchlist.indexOf(id);
  if (idx >= 0) { watchlist.splice(idx, 1); toast('Removed from watchlist', 'info'); }
  else           { watchlist.push(id);       toast('Saved to watchlist ♥', 'success'); }
}

function shareAuction() {
  toast('Link copied to clipboard!', 'success');
}
