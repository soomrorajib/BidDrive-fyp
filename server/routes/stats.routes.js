const router = require('express').Router();
const Auction = require('../models/Auction');
const User = require('../models/User');

/* GET /api/stats — public, read-only counters for the home page hero */
router.get('/', async (req, res) => {
  try {
    const [vehiclesSold, registeredUsers, liveAuctions, valueAgg] = await Promise.all([
      Auction.countDocuments({ status: 'sold' }),
      User.countDocuments({ role: { $ne: 'admin' } }),
      Auction.countDocuments({ status: 'live', endTime: { $gt: new Date() } }),
      Auction.aggregate([
        { $match: { status: 'sold' } },
        { $group: { _id: null, total: { $sum: '$currentBid' } } },
      ]),
    ]);
    const auctionValue = valueAgg.length ? valueAgg[0].total : 0;
    res.json({ vehiclesSold, registeredUsers, liveAuctions, auctionValue });
  } catch (err) {
    res.status(500).json({ message: 'Could not load stats.', error: err.message });
  }
});

module.exports = router;
