const mongoose = require('mongoose');

const auctionSchema = new mongoose.Schema(
  {
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    startBid: { type: Number, required: true },
    reservePrice: { type: Number },
    buyNowPrice: { type: Number },
    increment: { type: Number, default: 50000 },

    currentBid: { type: Number, required: true },
    highestBidder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    bidCount: { type: Number, default: 0 },

    startTime: { type: Date, default: Date.now },
    endTime: { type: Date, required: true },
    durationHours: { type: Number, default: 24 }, // remembered from listing creation, applied when admin approval goes live

    // anti-sniping: extend auction if a bid lands in final N seconds
    antiSnipeWindowSec: { type: Number, default: 60 },
    antiSnipeExtendSec: { type: Number, default: 120 },

    status: {
      type: String,
      enum: ['upcoming', 'live', 'ended', 'sold', 'cancelled'],
      default: 'upcoming',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Auction', auctionSchema);
