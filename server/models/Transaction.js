const mongoose = require('mongoose');

// Escrow simulation, per proposal's "Escrow Simulation (Prototype Level)" requirement.
// No real payment gateway is called — this just models and tracks the state machine
// so the flow can be demoed and later swapped for real JazzCash/Easypaisa integration.
const transactionSchema = new mongoose.Schema(
  {
    auction: { type: mongoose.Schema.Types.ObjectId, ref: 'Auction', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ['auction_win', 'buynow'], default: 'auction_win' },

    escrowStage: {
      type: String,
      enum: ['payment_secured', 'inspection', 'ownership_transfer', 'funds_released'],
      default: 'payment_secured',
    },
    status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
