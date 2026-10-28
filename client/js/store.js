/* ============================================================
   BidDrive — store.js
   Bridges the real backend API to the existing render functions.
   The UI code in pages.js/auctions.js/bidding.js/admin.js was built
   against flat mock objects (AUCTIONS, USERS_DB, etc.) — instead of
   rewriting every render function, we fetch from the API and reshape
   the response into those exact same shapes.
============================================================ */

const CAR_PALETTES = [
  { colors: ['#1D9E75', '#1D9E75', '#0F6E56', '#2C2C2A'], bg: '#e8f4f0' },
  { colors: ['#7F77DD', '#534AB7', '#3C3489', '#888'],    bg: '#eeeaf8' },
  { colors: ['#D85A30', '#993C1D', '#712B13', '#444'],    bg: '#fdf3ee' },
  { colors: ['#639922', '#3B6D11', '#27500A', '#444'],    bg: '#edf5e8' },
  { colors: ['#BA7517', '#854F0B', '#633806', '#333'],    bg: '#faeeda' },
  { colors: ['#185FA5', '#0C447C', '#042C53', '#444'],    bg: '#e8f0fb' },
];
function paletteFor(id) {
  const str = String(id);
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  return CAR_PALETTES[hash % CAR_PALETTES.length];
}

/* Convert a backend { vehicle, auction } pair into the flat shape the UI expects */
function mapToCardShape(vehicle, auction) {
  const pal = paletteFor(vehicle._id);
  const now = Date.now();
  const endTime = auction ? new Date(auction.endTime).getTime() : null;
  const timeLeft = endTime ? Math.max(0, Math.round((endTime - now) / 1000)) : 999999;

  let type = 'buynow';
  if (auction) {
    if (auction.status === 'upcoming') type = 'upcoming';
    else if (auction.status === 'live') type = 'live';
    else type = 'live'; // sold/ended still viewable
  }

  let listingType = 'auction';
  if (auction && auction.buyNowPrice && auction.increment > 0) listingType = 'both';
  else if (auction && auction.buyNowPrice && auction.increment === 0) listingType = 'buynow';

  return {
    id: vehicle._id,
    _mongoId: vehicle._id,
    auctionId: auction ? auction._id : null,
    make: vehicle.make, model: vehicle.model, variant: vehicle.variant || '',
    year: vehicle.year, type, listingType,
    city: vehicle.city, mileage: vehicle.mileage,
    trans: vehicle.transmission, fuel: vehicle.fuel, color: vehicle.color || '—',
    engine: vehicle.engine || '—', condition: vehicle.condition || 'Good',
    startBid: auction ? auction.startBid : null,
    currentBid: auction ? auction.currentBid : 0,
    buyNow: auction ? auction.buyNowPrice : null,
    increment: auction ? auction.increment : 50000,
    bids: auction ? auction.bidCount : 0,
    timeLeft,
    seller: {
      name: (vehicle.seller && vehicle.seller.name) || 'Seller',
      initials: ((vehicle.seller && vehicle.seller.name) || 'S').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
      rating: 4.7, sales: 0, verified: true,
    },
    desc: vehicle.description || '',
    colors: pal.colors, bg: pal.bg,
    photos: (vehicle.photos || []).map(fileUrl),
    bidHistory: [],
  };
}

/* ── Load approved auctions into the global AUCTIONS array used everywhere ── */
async function loadAuctions() {
  try {
    const { results } = await api('/vehicles');
    AUCTIONS.length = 0;
    results.forEach(({ vehicle, auction }) => AUCTIONS.push(mapToCardShape(vehicle, auction)));
  } catch (err) {
    console.error('Failed to load auctions:', err.message);
    toast(err.message, 'error');
  }
}

/* ── Load a single vehicle + its live bid history (for the detail page) ── */
async function loadVehicleDetail(id) {
  const { vehicle, auction } = await api('/vehicles/' + id);
  const card = mapToCardShape(vehicle, auction);
  if (auction) {
    const { bids } = await api('/auctions/' + auction._id + '/bids');
    card.bidHistory = bids.map(b => ({
      user: (b.bidder && b.bidder.name) || 'Bidder',
      init: ((b.bidder && b.bidder.name) || 'B').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2),
      amt: b.amount,
      time: new Date(b.createdAt).toLocaleTimeString(),
    }));
  }
  // Keep AUCTIONS in sync so other views (grid, dashboard) reflect latest state
  const idx = AUCTIONS.findIndex(a => a.id === card.id);
  if (idx >= 0) AUCTIONS[idx] = card; else AUCTIONS.push(card);
  return card;
}

/* ── Admin: pending listings → shape expected by admin.js ── */
async function loadAdminPending() {
  const { vehicles } = await api('/admin/pending-listings');
  ADMIN_PENDING.length = 0;
  vehicles.forEach(v => {
    const pal = paletteFor(v._id);
    ADMIN_PENDING.push({
      id: v._id, make: v.make, model: v.model + (v.year ? ' ' + v.year : ''),
      seller: (v.seller && v.seller.name) || 'Seller',
      price: v.startBid || 0,
      color: pal.colors[0], bg: pal.bg,
    });
  });
}

/* ── Admin: users → shape expected by admin.js ── */
async function loadAdminUsers() {
  const { users } = await api('/admin/users');
  USERS_DB.length = 0;
  users.forEach(u => USERS_DB.push({
    id: u._id, name: u.name, email: u.email, pass: null,
    role: u.role, status: u.status, listings: 0,
    joined: new Date(u.createdAt).toLocaleDateString('en-PK', { month: 'short', year: 'numeric' }),
  }));
}

/* ── Admin: disputes → shape expected by admin.js ── */
async function loadAdminDisputes() {
  const { disputes } = await api('/admin/disputes');
  ADMIN_DISPUTES.length = 0;
  disputes.forEach(d => ADMIN_DISPUTES.push({
    id: 'D-' + d._id.slice(-4).toUpperCase(),
    _mongoId: d._id,
    buyer: (d.buyer && d.buyer.name) || 'Buyer',
    seller: (d.seller && d.seller.name) || 'Seller',
    vehicle: '—',
    issue: d.issue,
    status: d.status,
    date: new Date(d.createdAt).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' }),
  }));
}

/* ── Admin: stats ── */
async function loadAdminStats() {
  return api('/admin/stats');
}

/* ── Home page hero stats (public) — on failure the "–" placeholders stay ── */
async function loadHomeStats() {
  try {
    const s = await api('/stats');
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    set('hs-sold',  fmt(s.vehiclesSold || 0));
    set('hs-users', fmt(s.registeredUsers || 0));
    set('hs-live',  fmt(s.liveAuctions || 0));
    set('hs-value', fmtPKRShort(s.auctionValue || 0));
  } catch (err) {
    console.error('Failed to load stats:', err.message);
  }
}

/* ── Notifications ── */
async function loadNotifications() {
  try {
    const { notifications } = await api('/notifications');
    NOTIFICATIONS.length = 0;
    notifications.forEach(n => NOTIFICATIONS.push({
      id: n._id, msg: n.message, icon: n.icon,
      unread: n.unread, time: new Date(n.createdAt).toLocaleString(),
    }));
    updateNotifDot();
  } catch (err) {
    // not logged in yet — fine, leave empty
  }
}

/* ── Seller: my listings ── */
async function loadMyVehicles() {
  const { vehicles } = await api('/vehicles/mine');
  return vehicles;
}

/* ── Buyer: my bid history → shape expected by dashboard.js (BIDS_PLACED) ── */
async function loadMyBids() {
  const { bids } = await api('/auctions/mine/bids');
  BIDS_PLACED.length = 0;
  bids.forEach(b => {
    if (!b.auction || !b.auction.vehicle) return;
    const card = mapToCardShape(b.auction.vehicle, b.auction);
    const idx = AUCTIONS.findIndex(a => a.id === card.id);
    if (idx >= 0) AUCTIONS[idx] = card; else AUCTIONS.push(card);
    BIDS_PLACED.push({ auctionId: card.id, amount: b.amount, status: b.amount >= card.currentBid ? 'leading' : 'outbid', time: new Date(b.createdAt).toLocaleString() });
  });
}

/* ── Transaction history → shape expected by dashboard.js (TRANSACTIONS) ── */
async function loadMyTransactions() {
  const { transactions } = await api('/transactions/mine');
  TRANSACTIONS.length = 0;
  transactions.forEach(t => {
    const vehicle = t.auction && t.auction.vehicle;
    TRANSACTIONS.push({
      id: 'TXN-' + t._id.slice(-6).toUpperCase(),
      vehicle: vehicle ? `${vehicle.make} ${vehicle.model} ${vehicle.year}` : '—',
      type: currentUser && String(t.buyer) === String(currentUser._id) ? 'Bought' : 'Sold',
      amount: t.amount,
      status: t.status === 'completed' ? 'Completed' : 'Active',
      date: new Date(t.createdAt).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }),
      escrowStage: t.escrowStage,
    });
  });
  return transactions;
}
