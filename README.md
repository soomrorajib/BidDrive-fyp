# BidDrive — Online Vehicle Auction Platform

Final Year Project — K22SW013, K22SW032, K22SW040
Supervisor: Engr. Qamar Un Nisa Kamal
Mehran University of Engineering & Technology, S.Z.A Bhutto Campus, Khairpur Mir's

This repo has two parts:

```
biddrive/
├── client/     ← your original frontend prototype (HTML/CSS/JS) — design untouched
└── server/     ← Node.js + Express + MongoDB + Socket.IO backend, built to match it
```

---

## 1. Run the frontend alone (no backend needed)

This is exactly what you had before, just organized into the right folder structure.

```
cd client
```
Open `index.html` directly in a browser, or use VS Code's Live Server extension.
Without a backend running, browsing/auth calls will show a "cannot reach server" message — this mode is just for checking the static design in isolation.

---

## 2. Run the full stack (frontend + real backend)

### Requirements
- Node.js 18+
- MongoDB running locally (`mongod`) **or** a free MongoDB Atlas cluster

### Steps

**a) Install and configure the backend**
```bash
cd server
npm install
cp .env.example .env
```
Open `.env` and set `MONGO_URI` to your local MongoDB or Atlas connection string, and change `JWT_SECRET` to any long random string.

**b) Start with a clean database**
```bash
npm run reset-db
```
This wipes every collection — no demo accounts, no sample vehicles, nothing pre-filled. You're starting from a genuinely empty database and will register real accounts and post real listings from here. (Safe to re-run any time you want a clean slate again.)

**c) Start the API server**
```bash
npm start
```
Runs on `http://localhost:5000` by default. Confirm it's alive:
```bash
curl http://localhost:5000/api/health
```

**d) Serve the frontend**
```bash
cd ../client
npx serve .          # or use Live Server in VS Code
```

### Creating your admin account
There's no self-service way to register as admin (correctly so — that shouldn't be a public option). Instead:

1. Register a normal account through the site (any role — Buyer, Seller, or Both)
2. Open **MongoDB Compass**, connect to your database, go to the `biddrive` → `users` collection
3. Find your account (search by email) and open the document
4. Change the `role` field from whatever it is to `admin`, then save
5. On the site, **sign out and sign back in** — the backend already enforces the new permission immediately, but the frontend needs a fresh login to know to show the Admin Panel button

### What's connected
Frontend and backend are now fully wired together — not just two separately-runnable pieces:

- **Auth** — login/register/logout/session-restore all call the real API, JWT stored in `localStorage`
- **Browsing** — home page and search/filter pull live data from `GET /api/vehicles`
- **Auction detail** — fetches the real vehicle + auction + bid history, and joins a Socket.IO room for live bid updates
- **Bidding** — bids are sent over Socket.IO (`place-bid` event) and broadcast to every connected viewer in real time, including anti-sniping auto-extension
- **Buy It Now / pre-bidding** — call the real `buy-now` / `prebid` endpoints
- **Seller dashboard** — "My Listings", "My Bids", "Transactions", and the Post Vehicle form all read from and write to the real API
- **Admin panel** — pending approvals, approve/reject, users, and disputes are all live, not mock data
- **Listing → auction lifecycle** — posting a vehicle creates a linked Auction (status `upcoming`) using the pricing/duration you set in the form; admin approval flips it `live` with a fresh countdown

### What's still a documented placeholder
- **File uploads** (vehicle photos, CNIC, registration book) — the form collects them and the schema has the fields (`vehicle.photos`, `vehicle.documents`), but they aren't actually uploaded to storage yet. Wiring multer + cloud storage (S3/Cloudinary, per the proposal) is the next piece.
- **Per-vehicle inspection reports** — the report viewer still shows placeholder content since there's no admin UI yet for entering structured inspection data.
- **Admin analytics tab** — still illustrative numbers; no aggregation endpoint yet.
- **Real payment gateway** — intentionally out of scope per the proposal (escrow is simulated).

---

## API Reference (backend)

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Create account |
| POST | `/api/auth/login` | — | Login, returns JWT |
| GET  | `/api/auth/me` | ✅ | Current user profile |
| GET  | `/api/vehicles` | — | Browse approved listings (`?make=&city=&maxPrice=&q=`) |
| GET  | `/api/vehicles/:id` | — | Vehicle + its auction |
| GET  | `/api/vehicles/mine` | ✅ seller | Your own listings |
| POST | `/api/vehicles` | ✅ seller | Create listing (goes to `pending`) |
| POST | `/api/auctions` | ✅ seller | Start an auction for an approved vehicle |
| GET  | `/api/auctions/:id/bids` | — | Bid history |
| POST | `/api/auctions/:id/bid` | ✅ | Place a bid (REST fallback) |
| POST | `/api/auctions/:id/buy-now` | ✅ | Buy It Now |
| GET  | `/api/admin/stats` | ✅ admin | Dashboard counters |
| GET  | `/api/admin/pending-listings` | ✅ admin | Listings awaiting approval |
| POST | `/api/admin/listings/:id/approve` | ✅ admin | Approve |
| POST | `/api/admin/listings/:id/reject` | ✅ admin | Reject |
| GET  | `/api/admin/users` | ✅ admin | All users |
| GET  | `/api/admin/disputes` | ✅ admin | All disputes |
| POST | `/api/admin/disputes/:id/resolve` | ✅ admin | Resolve a dispute |
| GET  | `/api/notifications` | ✅ | Your notifications |
| POST | `/api/price-predict` | — | AI price estimate (see below) |

### Socket.IO events (real-time bidding)
Client → server: `join-auction { auctionId }`, `place-bid { auctionId, amount, token }`
Server → client: `bid-update { currentBid, bidCount, bidderName, endTime }`, `auction-extended`, `bid-error`

The anti-sniping rule lives in `server/controllers/auctionController.js` (`placeBidLogic`): if a bid lands within the last 60 seconds, the auction end time auto-extends by 2 minutes — shared by both the Socket.IO handler and the REST fallback so the rule can't be bypassed by using one transport over the other.

---

## AI Price Predictor

Live in the Post Vehicle form (Step 2) — click **"Estimate Price"** and it calls `POST /api/price-predict` with make/model/year/mileage/condition/transmission, returning a low/suggested/high PKR range you can apply to the Starting Bid field with one click.

**Important for your defense:** this is an honest, transparent **rule-based heuristic**, not a trained machine learning model — there's no historical BidDrive sales dataset to train on yet. It works like this:
1. Look up a reference showroom price for the make/model (`server/utils/priceData.js`)
2. Apply compounding annual depreciation for the vehicle's age (calibrated to ~6%/year — Pakistan's used-car market holds value much better than global norms due to currency effects and import restrictions)
3. Adjust for mileage vs. what's expected for that age, vehicle condition, and transmission type
4. Return a point estimate plus a ±8% range

The depreciation rate was calibrated against realistic reference showroom prices for popular models (see `server/utils/priceData.js`) rather than picked arbitrarily — see the comments in `server/utils/pricePredictor.js` for the reasoning. It's built so the API contract (`{ estimate, low, high }`) wouldn't need to change if you later swap this out for a real regression model trained on actual transaction history.

## Architecture

Matches the 3-tier model from the proposal:

- **Presentation layer** — `client/` (HTML5, CSS3, vanilla JS)
- **Application layer** — `server/` (Node.js + Express, JWT auth, Socket.IO)
- **Data layer** — MongoDB via Mongoose (`server/models/`)

## Notes for the defense
- Payments/escrow are **simulated** per the proposal's scope — `Transaction.escrowStage` models the state machine (payment secured → inspection → ownership transfer → funds released) without a real payment gateway call.
- Password hashing via bcrypt, JWT auth, rate limiting on auth and bidding routes, and role-based access control (buyer/seller/admin) are all implemented in the backend as described under "Security & governance" in the proposal.
