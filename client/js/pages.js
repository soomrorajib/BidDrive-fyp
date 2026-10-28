/* ============================================================
   BidDrive — pages.js
   HTML template builders for every page
============================================================ */

/* ── HOME ── */
function renderHome() {
  document.getElementById('page-home').innerHTML = `
    <div class="hero">
      <div class="hero-accent"></div>
      <div class="hero-accent2"></div>
      <div class="hero-3d-stage">
        <div class="hero-3d-platform"></div>
        <div class="hero-3d-car">
          <svg viewBox="0 0 240 140" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="120" cy="118" rx="88" ry="10" fill="rgba(0,0,0,0.35)"/>
            <path d="M28 88 L40 52 Q48 40 64 38 L96 34 Q112 32 124 38 L168 46 Q188 50 198 66 L206 88 Z" fill="#D85A30"/>
            <path d="M74 44 L94 40 Q108 38 118 42 L148 50 L134 62 L82 62 Z" fill="#F0997B" opacity="0.85"/>
            <rect x="28" y="82" width="180" height="16" rx="8" fill="#993C1D"/>
            <circle cx="66" cy="102" r="17" fill="#1a1a18"/><circle cx="66" cy="102" r="8" fill="#666"/>
            <circle cx="172" cy="102" r="17" fill="#1a1a18"/><circle cx="172" cy="102" r="8" fill="#666"/>
            <rect x="20" y="70" width="12" height="10" rx="2" fill="#FAC775"/>
            <rect x="206" y="70" width="12" height="10" rx="2" fill="#FCEBEB"/>
          </svg>
        </div>
      </div>
      <div class="hero-pill">
        <span class="hero-pill-dot"></span>
        3 Live Auctions Happening Now
      </div>
      <h1>Pakistan's First <span>Real-Time</span><br>Vehicle Auction Platform</h1>
      <p>Bid on verified vehicles from trusted sellers. Transparent pricing, live competition, and secure escrow — all in one place.</p>
      <div class="hero-cta">
        <button class="btn btn-brand btn-lg" onclick="document.getElementById('auctions-section').scrollIntoView({behavior:'smooth'})">Browse Auctions</button>
        <button class="btn btn-outline btn-lg" onclick="requireAuth()">List Your Vehicle</button>
      </div>
      <div class="hero-stats">
        <div class="hero-stat"><span id="hs-sold">–</span><p>Vehicles Sold</p></div>
        <div class="hero-stat"><span id="hs-users">–</span><p>Registered Users</p></div>
        <div class="hero-stat"><span id="hs-live">–</span><p>Live Auctions</p></div>
        <div class="hero-stat"><span id="hs-value">–</span><p>Auction Value</p></div>
      </div>
    </div>

    <!-- Search bar -->
    <div class="search-bar">
      <div class="search-inner">
        <div class="search-row">
          <input class="search-input" id="searchQ" placeholder="Search make, model, city…" oninput="filterAuctions()" style="flex:2">
          <select class="search-input" id="filterMake" onchange="filterAuctions()" style="max-width:140px">
            <option value="">All Makes</option>
            <option>Toyota</option><option>Honda</option><option>Suzuki</option>
            <option>Hyundai</option><option>KIA</option><option>Changan</option>
          </select>
          <select class="search-input" id="filterType" onchange="filterAuctions()" style="max-width:140px">
            <option value="">All Types</option>
            <option>Sedan</option><option>SUV</option><option>Hatchback</option><option>Pickup</option>
          </select>
          <select class="search-input" id="filterPrice" onchange="filterAuctions()" style="max-width:160px">
            <option value="">Any Price</option>
            <option value="2000000">Under 20 Lac</option>
            <option value="5000000">Under 50 Lac</option>
            <option value="10000000">Under 1 Crore</option>
          </select>
          <button class="btn btn-brand" onclick="filterAuctions()">Search</button>
          <button class="btn btn-gray"  onclick="clearSearch()">Clear</button>
        </div>
        <div class="filter-tags">
          <span class="ftag on"  onclick="setFilter(this,'')">All</span>
          <span class="ftag"     onclick="setFilter(this,'live')">Live Now</span>
          <span class="ftag"     onclick="setFilter(this,'buynow')">Buy It Now</span>
          <span class="ftag"     onclick="setFilter(this,'upcoming')">Upcoming</span>
          <span class="ftag"     onclick="setFilter(this,'karachi')">Karachi</span>
          <span class="ftag"     onclick="setFilter(this,'lahore')">Lahore</span>
          <span class="ftag"     onclick="setFilter(this,'islamabad')">Islamabad</span>
        </div>
      </div>
    </div>

    <!-- Auction grid -->
    <div class="main-wrap" id="auctions-section">
      <div class="sec-head">
        <span class="sec-title" id="results-title">Live Auctions</span>
        <span id="results-count" style="font-size:0.8rem;color:var(--txt3)"></span>
      </div>
      <div class="auction-grid" id="auction-grid"></div>
      <div id="no-results" style="display:none;text-align:center;padding:60px">
        <div style="font-size:2.5rem;margin-bottom:12px">🔍</div>
        <div style="font-size:1rem;color:var(--txt2);font-weight:500;margin-bottom:6px">No vehicles found</div>
        <div style="font-size:0.85rem;color:var(--txt3);margin-bottom:16px">Try adjusting your search or filters</div>
        <button class="btn btn-gray" onclick="clearSearch()">Clear Filters</button>
      </div>
    </div>`;

  buildAuctionGrid(AUCTIONS);
  loadHomeStats();
}

/* ── WATCHLIST ── */
function renderWatchlistPage() {
  document.getElementById('page-watchlist').innerHTML = `
    <div class="main-wrap">
      <div class="sec-head">
        <span class="sec-title">My Watchlist</span>
        <span id="watchlist-count" style="font-size:0.82rem;color:var(--txt3)"></span>
      </div>
      <div class="auction-grid" id="watchlist-grid"></div>
      <div id="watchlist-empty" class="empty-state" style="display:none">
        <div class="empty-icon">🤍</div>
        <h3>Your watchlist is empty</h3>
        <p>Save auctions you're interested in</p>
        <button class="btn btn-brand" onclick="showPage('home')">Browse Auctions</button>
      </div>
    </div>`;
}

/* ── HOW IT WORKS ── */
function renderHowPage() {
  document.getElementById('page-how').innerHTML = `
    <div class="how-wrap">
      <div class="sec-head" style="margin-bottom:24px">
        <span class="sec-title">How BidDrive Works</span>
      </div>
      <div class="how-steps">
        ${[
          { n:'1', t:'Register & Verify',    d:'Create an account with CNIC verification. Sellers need additional dealer verification before their first listing is approved.' },
          { n:'2', t:'Browse & Bid',         d:'Browse verified listings. Place real-time bids or use Buy It Now. Watch live auctions update in real time.' },
          { n:'3', t:'Win & Pay Securely',   d:'Highest bidder wins. Funds held in secure escrow until vehicle inspection and delivery is confirmed.' },
          { n:'4', t:'Transfer & Done',      d:'Ownership transfer handled through BidDrive. Escrow released to the seller upon your delivery confirmation.' },
        ].map(s => `
          <div class="how-step">
            <div class="how-num">${s.n}</div>
            <div class="how-title">${s.t}</div>
            <p class="how-desc">${s.d}</p>
          </div>`).join('')}
      </div>

      <div class="card" style="margin-bottom:16px">
        <h3 style="font-family:var(--ff);font-weight:700;margin-bottom:16px">Frequently Asked Questions</h3>
        <div id="faq-wrap">
          ${FAQS.map((f, i) => `
            <div class="faq-item">
              <div class="faq-q" onclick="toggleFaq(${i})">
                ${f.q}
                <span class="faq-arrow" id="faq-arrow-${i}">+</span>
              </div>
              <div class="faq-a" id="faq-ans-${i}">${f.a}</div>
            </div>`).join('')}
        </div>
      </div>

      <div class="cta-banner">
        <h2>Ready to Start?</h2>
        <p>Join thousands of buyers and sellers on BidDrive today.</p>
        <button class="btn btn-outline btn-lg" onclick="showPage('signup')">Create Free Account</button>
      </div>
    </div>`;
}

/* ── NOTIFICATIONS ── */
function renderNotifPage() {
  document.getElementById('page-notif').innerHTML = `
    <div class="notif-wrap">
      <div class="sec-head">
        <span class="sec-title">Notifications</span>
        <span class="sec-link" onclick="markAllRead()">Mark all read</span>
      </div>
      <div class="card" style="padding:0;overflow:hidden" id="notif-list-wrap">
        ${buildNotifHTML()}
      </div>
    </div>`;
}

function buildNotifHTML() {
  return NOTIFICATIONS.map(n => `
    <div class="notif-item ${n.unread ? 'unread' : ''}" onclick="markRead('${n.id}',this)">
      <div class="notif-ic">${n.icon}</div>
      <div>
        <div class="notif-msg">${n.msg}</div>
        <div class="notif-time">${n.time}</div>
      </div>
    </div>`).join('');
}

async function markRead(id, el) {
  el.classList.remove('unread');
  const n = NOTIFICATIONS.find(x => x.id === id);
  if (n) n.unread = false;
  updateNotifDot();
  try { await api('/notifications/' + id + '/read', { method: 'POST', body: JSON.stringify({}) }); } catch (err) { /* best-effort */ }
}

async function markAllRead() {
  NOTIFICATIONS.forEach(n => n.unread = false);
  document.querySelectorAll('.notif-item').forEach(i => i.classList.remove('unread'));
  updateNotifDot();
  toast('All notifications marked as read', 'info');
  try { await api('/notifications/read-all', { method: 'POST', body: JSON.stringify({}) }); } catch (err) { /* best-effort */ }
}

/* ── DASHBOARD ── */
function renderDashboard() {
  document.getElementById('page-dashboard').innerHTML = `
    <div class="dash-layout">
      <!-- Sidebar -->
      <div class="sidebar">
        <div class="sb-user">
          <div class="sb-av" id="dash-av">${currentUser ? currentUser.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase() : 'U'}</div>
          <div class="sb-name" id="dash-name">${currentUser ? currentUser.name : 'User'}</div>
          <div class="sb-role" id="dash-role">${currentUser ? (currentUser.role === 'admin' ? 'Administrator' : currentUser.role === 'seller' ? 'Verified Seller' : 'Registered Buyer') : ''}</div>
        </div>
        <div class="sb-nav">
          ${[
            ['overview',     'Overview',      'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
            ['listings',     'My Listings',   'M9 19V6l12-3v13M9 19c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm12-3c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2z'],
            ['mybids',       'My Bids',       'M22 12l-4 0-3 9L9 3 6 12 2 12'],
            ['transactions', 'Transactions',  'M20 7H4a2 2 0 00-2 2v6a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2zM12 12m-2 0a2 2 0 104 0 2 2 0 00-4 0'],
            ['list-vehicle', 'Post Vehicle',  'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
            ['profile',      'My Profile',    'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z'],
          ].map(([sec, label, icon], i) => `
            <div class="sb-link ${i === 0 ? 'on' : ''}" onclick="dashSection('${sec}', this)">
              <svg viewBox="0 0 24 24"><path d="${icon}"/></svg>
              ${label}
            </div>`).join('')}
          <div class="sb-link" onclick="showPage('home')" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--bdr2)">
            <svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
            Back to Site
          </div>
        </div>
      </div>

      <!-- Content -->
      <div>
        <!-- Overview -->
        <div class="dash-section on" id="ds-overview">
          <div class="stat-cards" id="overview-stats"></div>
          <div class="tbl-wrap" style="margin-bottom:18px">
            <div class="tbl-head">
              <h3>My Listings</h3>
              <button class="btn btn-brand btn-sm" onclick="dashSection('list-vehicle',document.querySelector('.sb-link:nth-child(5)'))">+ New Listing</button>
            </div>
            <div class="scroll-x"><table class="data-table" id="overview-table"></table></div>
          </div>
          <div class="tbl-wrap">
            <div class="tbl-head"><h3>Active Bids</h3></div>
            <div class="scroll-x"><table class="data-table" id="mybids-table2"></table></div>
          </div>
        </div>

        <!-- Listings -->
        <div class="dash-section" id="ds-listings">
          <div class="tbl-wrap">
            <div class="tbl-head">
              <h3>All My Listings</h3>
              <button class="btn btn-brand btn-sm" onclick="dashSection('list-vehicle',document.querySelector('.sb-link:nth-child(5)'))">+ New Listing</button>
            </div>
            <div class="scroll-x"><table class="data-table" id="listings-full-table"></table></div>
          </div>
        </div>

        <!-- My Bids -->
        <div class="dash-section" id="ds-mybids">
          <div class="tbl-wrap">
            <div class="tbl-head"><h3>Auctions I'm Bidding On</h3></div>
            <div class="scroll-x"><table class="data-table" id="mybids-full-table"></table></div>
          </div>
        </div>

        <!-- Transactions -->
        <div class="dash-section" id="ds-transactions">
          <div class="tbl-wrap" style="margin-bottom:18px">
            <div class="tbl-head"><h3>Transaction History</h3></div>
            <div class="scroll-x"><table class="data-table" id="transactions-table"></table></div>
          </div>
          <div class="card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px">
              <div>
                <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem">Escrow Simulation</h3>
                <p style="font-size:0.8rem;color:var(--txt2)">Prototype flow required in proposal: payment hold, inspection, transfer and release.</p>
              </div>
              <span class="badge badge-pending">Prototype</span>
            </div>
            <div id="escrow-tracker"></div>
          </div>
        </div>

        <!-- List Vehicle -->
        <div class="dash-section" id="ds-list-vehicle">
          <div class="card">
            <h2 style="font-family:var(--ff);font-weight:700;margin-bottom:4px">Post a Vehicle</h2>
            <p style="font-size:0.85rem;color:var(--txt2);margin-bottom:20px">Fill in the details to submit your vehicle for admin review.</p>
            <div class="list-steps">
              <div class="step-tab on" id="step1-tab" onclick="listStep(1)">1. Vehicle Info</div>
              <div class="step-tab"   id="step2-tab" onclick="listStep(2)">2. Auction Setup</div>
              <div class="step-tab"   id="step3-tab" onclick="listStep(3)">3. Documents</div>
              <div class="step-tab"   id="step4-tab" onclick="listStep(4)">4. Submit</div>
            </div>

            <!-- Step 1 -->
            <div id="list-step1">
              <div class="form-row">
                <div class="form-group"><label class="form-label">Make *</label>
                  <select class="form-input" id="lv-make"><option value="">Select Make</option>
                    <option>Toyota</option><option>Honda</option><option>Suzuki</option>
                    <option>Hyundai</option><option>KIA</option><option>Changan</option><option>DFSK</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Model *</label>
                  <input class="form-input" id="lv-model" placeholder="e.g. Corolla Altis X">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">Year *</label>
                  <select class="form-input" id="lv-year"><option value="">Select Year</option>
                    ${Array.from({length:27},(_,i)=>2026-i).map(y=>`<option>${y}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Variant</label>
                  <input class="form-input" id="lv-variant" placeholder="e.g. 1.8 Grande">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">Transmission *</label>
                  <select class="form-input" id="lv-trans"><option value="">Select</option>
                    <option>Automatic</option><option>Manual</option><option>CVT</option><option>DSG</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Fuel Type *</label>
                  <select class="form-input" id="lv-fuel"><option value="">Select</option>
                    <option>Petrol</option><option>Diesel</option><option>CNG</option><option>Hybrid</option><option>Electric</option>
                  </select>
                </div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">Engine (CC)</label>
                  <input class="form-input" id="lv-engine" placeholder="e.g. 1800">
                </div>
                <div class="form-group"><label class="form-label">Mileage (km) *</label>
                  <input class="form-input" id="lv-mileage" type="number" placeholder="e.g. 52000">
                </div>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">Color</label>
                  <input class="form-input" id="lv-color" placeholder="e.g. Pearl White">
                </div>
                <div class="form-group"><label class="form-label">City *</label>
                  <select class="form-input" id="lv-city"><option value="">Select City</option>
                    <option>Karachi</option><option>Lahore</option><option>Islamabad</option>
                    <option>Rawalpindi</option><option>Faisalabad</option><option>Multan</option>
                    <option>Peshawar</option><option>Quetta</option><option>Hyderabad</option>
                  </select>
                </div>
              </div>
              <div class="form-group"><label class="form-label">Description *</label>
                <textarea class="form-input" id="lv-desc" placeholder="Describe condition, features, modifications…"></textarea>
              </div>
              <div class="form-row">
                <div class="form-group"><label class="form-label">Condition</label>
                  <select class="form-input" id="lv-condition">
                    <option>Excellent</option><option>Good</option><option>Fair</option><option>Needs Work</option>
                  </select>
                </div>
                <div class="form-group"><label class="form-label">Inspection Report</label>
                  <select class="form-input" id="lv-inspection">
                    <option>Available</option><option>Not Available</option>
                  </select>
                </div>
              </div>
              <button class="btn btn-brand" onclick="listStep(2)">Continue →</button>
            </div>

            <!-- Step 2 -->
            <div id="list-step2" style="display:none">
              <div class="form-row">
                <div class="form-group"><label class="form-label">Listing Type *</label>
                  <select class="form-input" id="lv-type" onchange="toggleListingType()">
                    <option value="auction">Live Auction</option>
                    <option value="buynow">Buy It Now</option>
                    <option value="both">Auction + Buy It Now</option>
                  </select>
                </div>
                <div class="form-group" id="auction-dur-grp"><label class="form-label">Duration</label>
                  <select class="form-input" id="lv-duration">
                    <option value="24">24 Hours</option><option value="48">48 Hours</option><option value="72">72 Hours</option><option value="168">7 Days</option>
                  </select>
                </div>
              </div>

              <div class="ai-price-box" id="ai-price-box">
                <div class="ai-price-head">
                  <div>
                    <div class="ai-price-title">🤖 AI Price Estimate</div>
                    <div class="ai-price-sub">Get a suggested starting bid based on make, model, year, mileage &amp; condition.</div>
                  </div>
                  <button class="btn btn-gray btn-sm" onclick="runPricePredictor()">Estimate Price</button>
                </div>
                <div id="ai-price-result"></div>
              </div>

              <div class="form-row">
                <div class="form-group"><label class="form-label">Starting Bid (PKR) *</label>
                  <input class="form-input" id="lv-start-bid" type="number" placeholder="e.g. 3500000">
                </div>
                <div class="form-group"><label class="form-label">Reserve Price (PKR)</label>
                  <input class="form-input" id="lv-reserve" type="number" placeholder="Minimum you will accept">
                </div>
              </div>
              <div class="form-row" id="buynow-price-grp" style="display:none">
                <div class="form-group"><label class="form-label">Buy It Now Price (PKR)</label>
                  <input class="form-input" id="lv-buynow-price" type="number" placeholder="Fixed purchase price">
                </div>
                <div></div>
              </div>
              <div class="form-group"><label class="form-label">Bid Increment</label>
                <select class="form-input" id="lv-increment">
                  <option value="25000">PKR 25,000</option>
                  <option value="50000">PKR 50,000</option>
                  <option value="100000">PKR 1,00,000</option>
                </select>
              </div>
              <div style="display:flex;gap:10px">
                <button class="btn btn-gray" onclick="listStep(1)">← Back</button>
                <button class="btn btn-brand" onclick="listStep(3)">Continue →</button>
              </div>
            </div>

            <!-- Step 3 -->
            <div id="list-step3" style="display:none">
              <div class="doc-grid">
                <div class="upload-box">
                  <div style="font-size:1.6rem;margin-bottom:6px">📷</div>
                  <div class="doc-card-title">Vehicle Photos *</div>
                  <div class="doc-card-meta">Min 4 clear photos: front, back, interior, engine.</div>
                  <input id="lv-photos" type="file" accept="image/*" multiple onchange="mockUploadStatus(this,'photos-status')">
                  <div class="upload-status" id="photos-status"></div>
                </div>
                <div class="upload-box">
                  <div style="font-size:1.6rem;margin-bottom:6px">🪪</div>
                  <div class="doc-card-title">Seller CNIC *</div>
                  <div class="doc-card-meta">Front/back CNIC image for secure verification.</div>
                  <input id="lv-cnic-doc" type="file" accept="image/*,.pdf" onchange="mockUploadStatus(this,'cnic-status')">
                  <div class="upload-status" id="cnic-status"></div>
                </div>
                <div class="upload-box">
                  <div style="font-size:1.6rem;margin-bottom:6px">📘</div>
                  <div class="doc-card-title">Registration Book *</div>
                  <div class="doc-card-meta">Vehicle registration / ownership proof.</div>
                  <input id="lv-reg-doc" type="file" accept="image/*,.pdf" onchange="mockUploadStatus(this,'reg-status')">
                  <div class="upload-status" id="reg-status"></div>
                </div>
                <div class="upload-box">
                  <div style="font-size:1.6rem;margin-bottom:6px">📋</div>
                  <div class="doc-card-title">Inspection Report</div>
                  <div class="doc-card-meta">Optional report improves buyer trust.</div>
                  <input id="lv-inspection-doc" type="file" accept="image/*,.pdf" onchange="mockUploadStatus(this,'insp-status')">
                  <div class="upload-status" id="insp-status"></div>
                </div>
              </div>
              <div style="display:flex;gap:10px">
                <button class="btn btn-gray" onclick="listStep(2)">← Back</button>
                <button class="btn btn-brand" onclick="listStep(4)">Continue →</button>
              </div>
            </div>

            <!-- Step 4 -->
            <div id="list-step4" style="display:none">
              <div class="card" style="background:var(--abg);border-color:rgba(186,117,23,0.2);margin-bottom:16px">
                <div style="font-weight:600;font-size:0.85rem;color:var(--amber);margin-bottom:8px">Submission Checklist</div>
                <div id="checklist" style="font-size:0.82rem;color:var(--amber);line-height:2"></div>
              </div>
              <div class="doc-grid" id="required-docs-preview"></div>
              <div style="display:flex;gap:10px">
                <button class="btn btn-gray" onclick="listStep(3)">← Back</button>
                <button class="btn btn-brand" onclick="submitListing()">Submit for Review</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Profile -->
        <div class="dash-section" id="ds-profile">
          <div class="card" style="margin-bottom:16px">
            <h3 style="font-family:var(--ff);font-weight:700;margin-bottom:18px">Personal Information</h3>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Full Name</label>
                <input class="form-input" id="p-name" value="${currentUser ? currentUser.name : ''}">
              </div>
              <div class="form-group"><label class="form-label">Email</label>
                <input class="form-input" id="p-email" value="${currentUser ? currentUser.email : ''}" readonly style="background:var(--surf3)">
              </div>
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">Phone</label>
                <input class="form-input" id="p-phone" value="0300-1234567">
              </div>
              <div class="form-group"><label class="form-label">City</label>
                <select class="form-input" id="p-city">
                  <option>Karachi</option><option>Lahore</option><option>Islamabad</option>
                </select>
              </div>
            </div>
            <div class="form-group"><label class="form-label">CNIC</label>
              <input class="form-input" value="42201-1234567-1" readonly style="background:var(--surf3)">
              <div style="font-size:0.72rem;color:var(--txt3);margin-top:3px">CNIC cannot be changed after verification.</div>
            </div>
            <button class="btn btn-brand" onclick="saveProfile()">Save Changes</button>
          </div>
          <div class="card" style="margin-bottom:16px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px">
              <h3 style="font-family:var(--ff);font-weight:700">Verification Documents</h3>
              <span class="badge badge-verified">Verified</span>
            </div>
            <div class="doc-grid">
              ${REQUIRED_DOCUMENTS.slice(0,3).map(d => `
                <div class="doc-card"><div class="doc-card-title">✅ ${d}</div><div class="doc-card-meta">Uploaded and reviewed by admin.</div></div>`).join('')}
            </div>
          </div>

          <div class="card" style="margin-bottom:16px">
            <h3 style="font-family:var(--ff);font-weight:700;margin-bottom:16px">Change Password</h3>
            <div class="form-group"><label class="form-label">Current Password</label>
              <input class="form-input" type="password" placeholder="••••••••">
            </div>
            <div class="form-row">
              <div class="form-group"><label class="form-label">New Password</label>
                <input class="form-input" type="password" placeholder="Min 8 characters">
              </div>
              <div class="form-group"><label class="form-label">Confirm New Password</label>
                <input class="form-input" type="password" placeholder="Repeat new password">
              </div>
            </div>
            <button class="btn btn-brand" onclick="toast('Password updated successfully!','success')">Update Password</button>
          </div>
          <div class="card">
            <h3 style="font-family:var(--ff);font-weight:700;margin-bottom:14px">Notification Preferences</h3>
            <div id="notif-prefs" style="display:flex;flex-direction:column;gap:12px"></div>
            <button class="btn btn-brand" style="margin-top:16px" onclick="toast('Preferences saved!','success')">Save Preferences</button>
          </div>
        </div>
      </div>
    </div>`;

  refreshDashboard();
  buildNotifPrefs();
}

/* ── ADMIN ── */
function renderAdmin() {
  document.getElementById('page-admin').innerHTML = `
    <div class="admin-hdr">
      <div class="admin-hdr-inner">
        <div>
          <div class="admin-hdr-title">Admin Panel</div>
          <div class="admin-hdr-sub">BidDrive Administration</div>
        </div>
        <button class="nbtn nbtn-ghost" onclick="showPage('home')">← Back to Site</button>
      </div>
    </div>
    <div class="admin-wrap">
      <div class="admin-stat-grid" id="admin-stat-grid"></div>
      <div class="admin-tabs">
        <div class="atab on" onclick="adminTab('approvals',this)">Pending Approvals</div>
        <div class="atab"    onclick="adminTab('listings',this)">All Listings</div>
        <div class="atab"    onclick="adminTab('users',this)">Users</div>
        <div class="atab"    onclick="adminTab('disputes',this)">Disputes</div>
        <div class="atab"    onclick="adminTab('analytics',this)">Analytics</div>
      </div>

      <div class="admin-panel on" id="ap-approvals">
        <div class="approval-grid">
          <div class="card">
            <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem;margin-bottom:14px">Pending Vehicle Listings</h3>
            <div id="admin-approvals-list"></div>
          </div>
          <div class="card">
            <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem;margin-bottom:14px">Recently Approved</h3>
            <div id="admin-approved-list"></div>
          </div>
        </div>
      </div>

      <div class="admin-panel" id="ap-listings">
        <div class="tbl-wrap">
          <div class="tbl-head">
            <h3>All Listings</h3>
            <input class="search-input" style="max-width:220px" placeholder="Search listings…" oninput="filterAllListings(this.value)">
          </div>
          <div class="scroll-x"><table class="data-table" id="admin-listings-table"></table></div>
        </div>
      </div>

      <div class="admin-panel" id="ap-users">
        <div class="tbl-wrap">
          <div class="tbl-head">
            <h3>All Users</h3>
            <input class="search-input" style="max-width:220px" placeholder="Search users…" oninput="filterUsers(this.value)">
          </div>
          <div class="scroll-x"><table class="data-table" id="admin-users-table"></table></div>
        </div>
      </div>

      <div class="admin-panel" id="ap-disputes">
        <div class="card">
          <h3 style="font-family:var(--ff);font-weight:700;font-size:0.95rem;margin-bottom:14px">Open Disputes</h3>
          <div id="admin-disputes-list"></div>
        </div>
      </div>

      <div class="admin-panel" id="ap-analytics">
        <div class="analytics-grid" id="admin-analytics-grid"></div>
      </div>
    </div>`;

  buildAdminStats();
  buildAdminApprovals();
  buildAdminAllListings();
  buildAdminUsers();
  buildAdminDisputes();
  buildAdminAnalytics();
}

/* ── LOGIN ── */
function renderLogin() {
  document.getElementById('page-login').innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-logo"><div class="logo">Bid<em>Drive</em></div></div>
        <div class="auth-t">Welcome back</div>
        <div class="auth-s">Sign in to your BidDrive account</div>
        <div class="form-group">
          <label class="form-label">Email Address</label>
          <input class="form-input" id="login-email" type="email" placeholder="ali@example.com">
          <div class="form-error" id="le-err">Please enter a valid email address</div>
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input class="form-input" id="login-pass" type="password" placeholder="••••••••" onkeydown="if(event.key==='Enter')doLogin()">
          <div class="form-error" id="lp-err">Password is required</div>
        </div>
        <div style="text-align:right;margin-bottom:14px;font-size:0.8rem">
          <a style="color:var(--brand);cursor:pointer" onclick="openModal('forgot-password-modal')">Forgot password?</a>
        </div>
        <button class="btn btn-brand btn-block" onclick="doLogin()">Sign In</button>

        <div class="auth-divider"><span>or</span></div>
        <div id="google-btn-login" style="display:flex;justify-content:center"></div>

        <div class="auth-switch">Don't have an account? <a onclick="showPage('signup')">Register here</a></div>
      </div>
    </div>`;
  renderGoogleButton('google-btn-login');
}

/* ── SIGNUP ── */
function renderSignup() {
  document.getElementById('page-signup').innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-logo"><div class="logo">Bid<em>Drive</em></div></div>
        <div class="auth-t">Create Account</div>
        <div class="auth-s">Join Pakistan's #1 vehicle auction platform</div>
        <div style="margin-bottom:14px">
          <div class="form-label">I am a:</div>
          <div class="role-btns">
            <div class="role-btn on" onclick="selectRole(this,'buyer')">Buyer</div>
            <div class="role-btn"   onclick="selectRole(this,'seller')">Seller / Dealer</div>
            <div class="role-btn"   onclick="selectRole(this,'both')">Both</div>
          </div>
        </div>
        <input type="hidden" id="signup-role" value="buyer">
        <div class="form-row">
          <div class="form-group"><label class="form-label">First Name *</label><input class="form-input" id="su-fname" placeholder="Muhammad"></div>
          <div class="form-group"><label class="form-label">Last Name *</label><input class="form-input" id="su-lname" placeholder="Ali"></div>
        </div>
        <div class="form-group"><label class="form-label">Email Address *</label><input class="form-input" id="su-email" type="email" placeholder="ali@example.com"></div>
        <div class="form-group"><label class="form-label">Phone Number *</label><input class="form-input" id="su-phone" type="tel" placeholder="0300-1234567"></div>
        <div class="form-group"><label class="form-label">CNIC *</label><input class="form-input" id="su-cnic" placeholder="42201-1234567-1"></div>
        <div id="dealer-fields" style="display:none">
          <div class="form-group"><label class="form-label">Business / Dealer Name</label><input class="form-input" id="su-dealer" placeholder="e.g. Ali Motors"></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Password *</label><input class="form-input" id="su-pass" type="password" placeholder="Min 8 characters"></div>
          <div class="form-group"><label class="form-label">Confirm Password *</label><input class="form-input" id="su-pass2" type="password" placeholder="Repeat password"></div>
        </div>
        <div style="font-size:0.75rem;color:var(--txt2);margin-bottom:14px;line-height:1.6">
          By registering you agree to BidDrive's
          <a style="color:var(--brand);cursor:pointer" onclick="toast('Terms of Service page coming soon','info')">Terms of Service</a> and
          <a style="color:var(--brand);cursor:pointer" onclick="toast('Privacy Policy page coming soon','info')">Privacy Policy</a>.
        </div>
        <button class="btn btn-brand btn-block" onclick="doSignup()">Create Account</button>

        <div class="auth-divider"><span>or</span></div>
        <div id="google-btn-signup" style="display:flex;justify-content:center"></div>

        <div class="auth-switch" style="margin-top:14px">Already have an account? <a onclick="showPage('login')">Sign in</a></div>
      </div>
    </div>`;
  renderGoogleButton('google-btn-signup');
}
