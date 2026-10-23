/* ============================================================
   BidDrive — data.js
   Live application data (AUCTIONS, USERS_DB, ADMIN_PENDING, etc.)
   is now loaded from the real backend at runtime — see js/store.js.
   These arrays stay declared here as mutable `const` arrays so the
   rest of the codebase (which reads/writes them directly) keeps
   working unchanged; store.js clears and repopulates them on load.

   Static reference content that ISN'T backed by an API endpoint
   (FAQs, required document checklist) stays here as real data.
============================================================ */

const AUCTIONS       = [];
const USERS_DB        = [];
const BIDS_PLACED     = [];
const TRANSACTIONS    = [];
const NOTIFICATIONS   = [];
const ADMIN_PENDING   = [];
const ADMIN_DISPUTES  = [];
const PRE_BIDS        = [];

const FAQS = [
  { q: 'How does the bidding work?',           a: 'Place a bid higher than the current bid plus the minimum increment. The highest bidder when the timer runs out wins the vehicle.' },
  { q: 'What is the Buy It Now option?',       a: 'Sellers may set a fixed "Buy It Now" price. Paying that price immediately ends the auction and you win the vehicle.' },
  { q: 'How is payment handled?',              a: 'BidDrive uses an escrow system. Funds are held securely by BidDrive until vehicle delivery is confirmed by both parties.' },
  { q: 'What if I win and change my mind?',    a: 'Winning bidders are legally committed. Cancellations may result in a penalty fee. Contact support immediately if there is an issue.' },
  { q: 'How are vehicles verified?',           a: 'All listings are reviewed by our admin team. Sellers must submit registration documents and may also provide professional inspection reports.' },
  { q: 'Can I sell my vehicle on BidDrive?',   a: 'Yes! Register as a Seller, complete identity verification, then submit your vehicle listing. Our admin will review and approve it within 24 hours.' },
];

const ESCROW_FLOW = [
  { step: 'Payment Secured', desc: 'Buyer payment is held by BidDrive escrow.', status: 'pending' },
  { step: 'Vehicle Inspection', desc: 'Buyer reviews vehicle and documents before delivery confirmation.', status: 'pending' },
  { step: 'Ownership Transfer', desc: 'Seller and admin complete transfer documentation.', status: 'pending' },
  { step: 'Funds Released', desc: 'Escrow amount is released to seller after confirmation.', status: 'pending' }
];

const REQUIRED_DOCUMENTS = [
  'Seller CNIC Front/Back',
  'Vehicle Registration Book',
  'Recent Vehicle Photos',
  'Inspection Report (optional but recommended)',
  'Tax / Token Proof'
];

// Fallback content only — real per-vehicle inspection data will come from
// the backend once the admin UI collects structured inspection fields.
const INSPECTION_REPORTS = {};
