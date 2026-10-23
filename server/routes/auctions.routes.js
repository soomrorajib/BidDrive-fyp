const router = require('express').Router();
const { createAuction, getBidHistory, placeBid, buyNow, createPreBid, myPreBids, myBids } = require('../controllers/auctionController');
const { protect, requireRole } = require('../middleware/auth');
const { bidLimiter } = require('../middleware/rateLimiters');

router.post('/', protect, requireRole('seller', 'both'), createAuction);
router.get('/prebids/mine', protect, myPreBids);
router.get('/mine/bids', protect, myBids);
router.get('/:id/bids', getBidHistory);
router.post('/:id/bid', protect, bidLimiter, placeBid); // fallback; Socket.IO is primary path
router.post('/:id/buy-now', protect, buyNow);
router.post('/:id/prebid', protect, createPreBid);

module.exports = router;
