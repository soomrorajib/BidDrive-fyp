const router = require('express').Router();
const Transaction = require('../models/Transaction');
const { protect } = require('../middleware/auth');

/* GET /api/transactions/mine — as buyer or seller */
router.get('/mine', protect, async (req, res) => {
  const transactions = await Transaction.find({
    $or: [{ buyer: req.user._id }, { seller: req.user._id }],
  })
    .populate({ path: 'auction', populate: { path: 'vehicle' } })
    .sort('-createdAt');
  res.json({ transactions });
});

module.exports = router;
