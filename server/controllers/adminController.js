const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Dispute = require('../models/Dispute');
const Notification = require('../models/Notification');
const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const PreBid = require('../models/PreBid');
const Transaction = require('../models/Transaction');
const path = require('path');
const fs = require('fs');
const { PHOTO_DIR, DOC_DIR } = require('../middleware/upload');

/* GET /api/admin/pending-listings */
async function getPendingListings(req, res) {
  const vehicles = await Vehicle.find({ status: 'pending' }).populate('seller', 'name email');
  res.json({ vehicles });
}

/* POST /api/admin/listings/:id/approve */
async function approveListing(req, res) {
  const vehicle = await Vehicle.findByIdAndUpdate(
    req.params.id,
    { status: 'approved', adminNotes: req.body.notes || '' },
    { new: true }
  );
  if (!vehicle) return res.status(404).json({ message: 'Listing not found.' });

  // Activate the linked auction with a fresh countdown starting now — the seller's
  // chosen duration was remembered on the Auction record when the listing was created.
  const auction = await Auction.findOne({ vehicle: vehicle._id });
  if (auction && auction.status === 'upcoming') {
    auction.status = 'live';
    auction.endTime = new Date(Date.now() + (auction.durationHours || 24) * 3600 * 1000);
    await auction.save();
  }

  await Notification.create({
    user: vehicle.seller,
    message: `Your listing "${vehicle.make} ${vehicle.model}" has been approved and published.`,
    icon: '✅',
  });

  res.json({ vehicle, auction });
}

/* POST /api/admin/listings/:id/reject */
async function rejectListing(req, res) {
  const vehicle = await Vehicle.findByIdAndUpdate(
    req.params.id,
    { status: 'rejected', adminNotes: req.body.notes || '' },
    { new: true }
  );
  if (!vehicle) return res.status(404).json({ message: 'Listing not found.' });

  await Notification.create({
    user: vehicle.seller,
    message: `Your listing "${vehicle.make} ${vehicle.model}" was rejected. ${req.body.notes || ''}`,
    icon: '🔴',
  });

  res.json({ vehicle });
}

/* GET /api/admin/users */
async function getUsers(req, res) {
  const users = await User.find().select('-password').sort('-createdAt');
  res.json({ users });
}

/* POST /api/admin/users/:id/suspend */
async function suspendUser(req, res) {
  const user = await User.findByIdAndUpdate(req.params.id, { status: 'suspended' }, { new: true });
  res.json({ user: user?.toSafeJSON?.() || user });
}

/* GET /api/admin/disputes */
async function getDisputes(req, res) {
  const disputes = await Dispute.find().populate('buyer seller', 'name').sort('-createdAt');
  res.json({ disputes });
}

/* POST /api/admin/disputes/:id/resolve */
async function resolveDispute(req, res) {
  const dispute = await Dispute.findByIdAndUpdate(req.params.id, { status: 'Resolved' }, { new: true });
  if (!dispute) return res.status(404).json({ message: 'Dispute not found.' });
  res.json({ dispute });
}

/* GET /api/admin/stats — dashboard counters */
async function getStats(req, res) {
  const [activeListings, liveAuctions, totalUsers, openDisputes] = await Promise.all([
    Vehicle.countDocuments({ status: 'approved' }),
    Auction.countDocuments({ status: 'live', endTime: { $gt: new Date() } }),
    User.countDocuments({ role: { $ne: 'admin' } }),
    Dispute.countDocuments({ status: { $ne: 'Resolved' } }),
  ]);
  res.json({ activeListings, liveAuctions, totalUsers, openDisputes });
}

/* GET /api/admin/vehicles — every listing regardless of status, for admin
   to browse and manage (not just the ones still pending review) */
async function getAllVehicles(req, res) {
  const vehicles = await Vehicle.find().populate('seller', 'name email').sort('-createdAt');
  res.json({ vehicles });
}

/* DELETE /api/admin/vehicles/:id — permanently remove a listing and
   everything tied to it: its auction, any bids/pre-bids/transactions on
   that auction, and the actual photo/document files on disk. Admin-only,
   works regardless of the vehicle's current status. */
async function deleteVehicle(req, res) {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });

  const auctions = await Auction.find({ vehicle: vehicle._id });
  const auctionIds = auctions.map((a) => a._id);

  await Promise.all([
    Bid.deleteMany({ auction: { $in: auctionIds } }),
    PreBid.deleteMany({ auction: { $in: auctionIds } }),
    Transaction.deleteMany({ auction: { $in: auctionIds } }),
    Auction.deleteMany({ vehicle: vehicle._id }),
  ]);

  // Best-effort cleanup of the actual files — a missing file is not an error
  (vehicle.photos || []).forEach((p) => fs.unlink(path.join(PHOTO_DIR, path.basename(p)), () => {}));
  ['cnic', 'registrationBook', 'inspectionReport'].forEach((key) => {
    const docPath = vehicle.documents && vehicle.documents[key];
    if (docPath) fs.unlink(path.join(DOC_DIR, path.basename(docPath)), () => {});
  });

  await Vehicle.deleteOne({ _id: vehicle._id });

  res.json({ message: `${vehicle.make} ${vehicle.model} and all related data deleted.` });
}

module.exports = {
  getPendingListings,
  approveListing,
  rejectListing,
  getUsers,
  suspendUser,
  getDisputes,
  resolveDispute,
  getStats,
  getAllVehicles,
  deleteVehicle,
};
