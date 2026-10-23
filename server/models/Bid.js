const mongoose = require('mongoose');

const bidSchema = new mongoose.Schema(
  {
    auction: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
    bidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['bid', 'buynow', 'prebid'], default: 'bid' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bid', bidSchema);
