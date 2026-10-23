const mongoose = require('mongoose');

// Advance bids placed before an upcoming auction goes live.
// Per proposal: "stored securely and applied through Socket.IO when auction starts."
const preBidSchema = new mongoose.Schema(
  {
    auction: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['Scheduled', 'Applied', 'Cancelled'], default: 'Scheduled' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PreBid', preBidSchema);
