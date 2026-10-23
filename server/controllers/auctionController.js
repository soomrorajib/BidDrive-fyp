const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Vehicle = require('../models/Vehicle');
const Notification = require('../models/Notification');
const Transaction = require('../models/Transaction');
const PreBid = require('../models/PreBid');

/* POST /api/auctions — seller starts an auction for an approved vehicle */
async function createAuction(req, res) {
  try {
    const { vehicleId, startBid, reservePrice, buyNowPrice, increment, durationHours } = req.body;

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });
    if (String(vehicle.seller) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You do not own this listing.' });
    }
    if (vehicle.status !== 'approved') {
      return res.status(400).json({ message: 'Vehicle must be admin-approved before starting an auction.' });
    }

    const endTime = new Date(Date.now() + (Number(durationHours) || 24) * 3600 * 1000);

    const auction = await Auction.create({
      vehicle: vehicle._id,
      startBid,
      currentBid: startBid,
      reservePrice,
      buyNowPrice,
      increment: increment || 50000,
      endTime,
      status: 'live',
    });

    res.status(201).json({ auction });
  } catch (err) {
    res.status(500).json({ message: 'Could not start auction.', error: err.message });
  }
}

/* GET /api/auctions/:id/bids — bid history */
async function getBidHistory(req, res) {
  try {
    const bids = await Bid.find({ auction: req.params.id })
      .populate('bidder', 'name')
      .sort('-createdAt')
      .limit(50);
    res.json({ bids });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch bid history.', error: err.message });
  }
}

/**
 * Core bid placement logic — used by both the REST route (fallback) and the
 * Socket.IO handler (primary path for real-time bidding). Kept as a plain
 * function so both transports share identical validation rules.
 */
async function placeBidLogic({ auctionId, userId, amount }) {
  const auction = await Auction.findById(auctionId);
  if (!auction) throw { status: 404, message: 'Auction not found.' };
  if (auction.status !== 'live') throw { status: 400, message: 'This auction is not live.' };
  if (new Date() > auction.endTime) throw { status: 400, message: 'Auction has already ended.' };

  const minBid = auction.currentBid + auction.increment;
  if (amount < minBid) {
    throw { status: 400, message: `Minimum bid is PKR ${minBid.toLocaleString('en-PK')}.` };
  }

  auction.currentBid = amount;
  auction.highestBidder = userId;
  auction.bidCount += 1;

  // Anti-sniping: extend the auction if this bid lands within the final window
  const msLeft = auction.endTime.getTime() - Date.now();
  let extended = false;
  if (msLeft < auction.antiSnipeWindowSec * 1000) {
    auction.endTime = new Date(Date.now() + auction.antiSnipeExtendSec * 1000);
    extended = true;
  }

  await auction.save();
  const bid = await Bid.create({ auction: auction._id, bidder: userId, amount, type: 'bid' });

  return { auction, bid, extended };
}

/* POST /api/auctions/:id/bid — REST fallback for placing a bid (Socket.IO is primary) */
async function placeBid(req, res) {
  try {
    const { amount } = req.body;
    const result = await placeBidLogic({
      auctionId: req.params.id,
      userId: req.user._id,
      amount: Number(amount),
    });
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message || 'Could not place bid.' });
  }
}

/* POST /api/auctions/:id/buy-now */
async function buyNow(req, res) {
  try {
    const auction = await Auction.findById(req.params.id).populate('vehicle');
    if (!auction) return res.status(404).json({ message: 'Auction not found.' });
    if (!auction.buyNowPrice) return res.status(400).json({ message: 'Buy It Now is not available for this listing.' });
    if (auction.status !== 'live') return res.status(400).json({ message: 'Auction is not live.' });

    auction.status = 'sold';
    auction.currentBid = auction.buyNowPrice;
    auction.highestBidder = req.user._id;
    await auction.save();

    await Bid.create({ auction: auction._id, bidder: req.user._id, amount: auction.buyNowPrice, type: 'buynow' });

    const vehicle = await Vehicle.findByIdAndUpdate(auction.vehicle._id, { status: 'sold' });

    const txn = await Transaction.create({
      auction: auction._id,
      buyer: req.user._id,
      seller: vehicle.seller,
      amount: auction.buyNowPrice,
      type: 'buynow',
      escrowStage: 'payment_secured',
    });

    await Notification.create({
      user: vehicle.seller,
      message: `Your vehicle "${vehicle.make} ${vehicle.model}" was purchased via Buy It Now for PKR ${auction.buyNowPrice.toLocaleString('en-PK')}.`,
      icon: '💰',
    });

    res.json({ auction, transaction: txn });
  } catch (err) {
    res.status(500).json({ message: 'Purchase failed.', error: err.message });
  }
}

/* POST /api/auctions/:id/prebid — advance bid before auction goes live */
async function createPreBid(req, res) {
  try {
    const { amount } = req.body;
    const auction = await Auction.findById(req.params.id);
    if (!auction) return res.status(404).json({ message: 'Auction not found.' });

    const minBid = auction.currentBid + auction.increment;
    if (Number(amount) < minBid) {
      return res.status(400).json({ message: `Minimum pre-bid is PKR ${minBid.toLocaleString('en-PK')}.` });
    }

    const preBid = await PreBid.create({ auction: auction._id, user: req.user._id, amount: Number(amount) });
    res.status(201).json({ preBid });
  } catch (err) {
    res.status(500).json({ message: 'Could not save pre-bid.', error: err.message });
  }
}

/* GET /api/auctions/prebids/mine */
async function myPreBids(req, res) {
  const preBids = await PreBid.find({ user: req.user._id }).populate('auction');
  res.json({ preBids });
}

/* GET /api/auctions/mine/bids — buyer's own bid history across all auctions */
async function myBids(req, res) {
  const bids = await Bid.find({ bidder: req.user._id, type: 'bid' })
    .populate({ path: 'auction', populate: { path: 'vehicle' } })
    .sort('-createdAt');
  res.json({ bids });
}

module.exports = { createAuction, getBidHistory, placeBid, placeBidLogic, buyNow, createPreBid, myPreBids, myBids };
