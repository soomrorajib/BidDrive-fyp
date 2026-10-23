/**
 * Resets the password for any one account by email — for whenever you
 * (or a teammate) forget a password and there's no "forgot password"
 * email flow built yet.
 *
 * Usage:
 *   node seed/reset-password.js <email> <newPassword>
 *
 * Example:
 *   node seed/reset-password.js mumtazmahar32@gmail.com MyNewPass123
 *
 * The password gets properly bcrypt-hashed via the User model's normal
 * save hook — this script never touches or stores the plaintext anywhere
 * except your terminal history, so pick something you'll actually type
 * again once and then just remember.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function resetPassword() {
  const [, , email, newPassword] = process.argv;

  if (!email || !newPassword) {
    console.error('Usage: node seed/reset-password.js <email> <newPassword>');
    process.exit(1);
  }
  if (newPassword.length < 6) {
    console.error('Password must be at least 6 characters.');
    process.exit(1);
  }

  await connectDB();

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    console.error(`No user found with email ${email}.`);
    await mongoose.connection.close();
    process.exit(1);
  }

  user.password = newPassword; // pre-save hook hashes this automatically
  await user.save();

  console.log(`✅ Password reset for ${user.name} (${user.email}, role: ${user.role}).`);
  console.log('You can log in with the new password now.');

  await mongoose.connection.close();
  process.exit(0);
}

resetPassword().catch((err) => {
  console.error('Reset failed:', err);
  process.exit(1);
});
