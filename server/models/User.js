const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Password is only required for accounts created the normal way.
    // Google-signed-in accounts have no password — googleId identifies them instead.
    password: { type: String, minlength: 6, select: false },
    googleId: { type: String, unique: true, sparse: true },
    avatar: { type: String },

    phone: { type: String, trim: true },
    cnic: { type: String, trim: true },
    city: { type: String, trim: true },
    role: { type: String, enum: ['buyer', 'seller', 'both', 'admin'], default: 'buyer' },
    dealerName: { type: String, trim: true },
    status: { type: String, enum: ['pending', 'verified', 'suspended'], default: 'pending' },
    watchlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' }],

    // Forgot-password flow — token is stored hashed (never the raw value),
    // same principle as passwords: if the DB ever leaked, a stolen hash
    // can't be used to reset anyone's account.
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

// Hash password before save (only runs when a password exists/changed —
// Google accounts skip this entirely since they have no password field set)
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (candidate) {
  if (!this.password) return Promise.resolve(false); // Google-only account, no password to compare
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
