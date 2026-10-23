/**
 * Database reset utility — wipes every collection so you're starting from a
 * completely clean, empty database. No demo accounts, no sample vehicles.
 *
 * Use this any time you want a fresh slate (e.g. before a real demo/defense).
 * Run with:  npm run reset-db
 *
 * After running this, you'll need at least one admin account to approve
 * real listings — see the "Creating your admin account" section in the
 * README for how to promote a normal registered account to admin via
 * MongoDB Compass.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const PreBid = require('../models/PreBid');
const Dispute = require('../models/Dispute');
const Notification = require('../models/Notification');
const Transaction = require('../models/Transaction');

async function resetDatabase() {
  await connectDB();
  console.log('Wiping all collections...');

  await Promise.all([
    User.deleteMany({}),
    Vehicle.deleteMany({}),
    Auction.deleteMany({}),
    Bid.deleteMany({}),
    PreBid.deleteMany({}),
    Dispute.deleteMany({}),
    Notification.deleteMany({}),
    Transaction.deleteMany({}),
  ]);

  console.log('Database is now empty.');
  console.log('Register your first account through the site, then promote it to admin');
  console.log('via MongoDB Compass — see the README for exact steps.');

  await mongoose.connection.close();
  process.exit(0);
}

resetDatabase().catch((err) => {
  console.error('Reset failed:', err);
  process.exit(1);
});
