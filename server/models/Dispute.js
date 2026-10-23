const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    auction: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction' },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    issue: { type: String, required: true },
    status: { type: String, enum: ['Open', 'Under Review', 'Resolved'], default: 'Open' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Dispute', disputeSchema);
