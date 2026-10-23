const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    make: { type: String, required: true },
    model: { type: String, required: true },
    variant: { type: String, default: '' },
    year: { type: Number, required: true },
    mileage: { type: Number, required: true },
    transmission: { type: String, required: true },
    fuel: { type: String, required: true },
    engine: { type: String, default: '' },
    color: { type: String, default: '' },
    condition: { type: String, default: 'Good' },
    city: { type: String, required: true },
    description: { type: String, default: '' },

    photos: [{ type: String }], // file paths / URLs
    documents: {
      cnic: { type: String },
      registrationBook: { type: String },
      inspectionReport: { type: String },
    },

    inspection: {
      score: Number,
      engine: String,
      body: String,
      documents: String,
      accident: String,
      remarks: String,
    },

    listingType: { type: String, enum: ['auction', 'buynow', 'both'], default: 'auction' },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected', 'sold', 'expired'],
      default: 'pending',
    },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
