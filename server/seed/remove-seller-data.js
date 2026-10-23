/**
 * Removes one seller account and everything tied to it — their vehicles,
 * the linked auctions, and the user record itself. Used here to undo the
 * bulk-imported 10 cars and the seller account they were attached to,
 * so you can start fully fresh with a new seller account and manually
 * upload real listings/photos/documents through the site itself.
 *
 * Run with:  node seed/remove-seller-data.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Auction = require('../models/Auction');

// ── Change this if you want to remove a different seller ──
const SELLER_EMAIL = 'khanalisoomrosahab@gmail.com';

async function removeSellerData() {
  await connectDB();

  const user = await User.findOne({ email: SELLER_EMAIL.toLowerCase() });
  if (!user) {
    console.log(`No user found with email ${SELLER_EMAIL} — nothing to remove.`);
    await mongoose.connection.close();
    process.exit(0);
  }

  const vehicles = await Vehicle.find({ seller: user._id });
  const vehicleIds = vehicles.map((v) => v._id);

  console.log(`Found ${vehicles.length} vehicle(s) belonging to ${user.name} (${user.email}):`);
  vehicles.forEach((v) => console.log(`  - ${v.make} ${v.model} ${v.year}`));

  const auctionResult = await Auction.deleteMany({ vehicle: { $in: vehicleIds } });
  const vehicleResult = await Vehicle.deleteMany({ seller: user._id });
  await User.deleteOne({ _id: user._id });

  console.log(`Deleted ${auctionResult.deletedCount} auction(s), ${vehicleResult.deletedCount} vehicle(s), and the user account.`);
  console.log('Done. Register a fresh seller account and add listings manually through the site.');

  await mongoose.connection.close();
  process.exit(0);
}

removeSellerData().catch((err) => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
