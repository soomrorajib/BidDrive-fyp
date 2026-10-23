const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { placeBidLogic } = require('../controllers/auctionController');

/**
 * Wires Socket.IO events for live auctions.
 *
 * Client events (sent to server):
 *   join-auction   { auctionId }
 *   leave-auction  { auctionId }
 *   place-bid      { auctionId, amount, token }   token = JWT, sent per-call so the
 *                                                  socket doesn't need a persistent
 *                                                  auth handshake for this prototype
 *
 * Server events (broadcast to room `auction:<id>`):
 *   bid-update     { currentBid, bidCount, bidder, auctionId, endTime, extended }
 *   bid-error      { message }   (sent only to the bidder who triggered it)
 */
function registerAuctionSocket(io) {
  io.on('connection', (socket) => {
    socket.on('join-auction', ({ auctionId }) => {
      if (!auctionId) return;
      socket.join(`auction:${auctionId}`);
    });

    socket.on('leave-auction', ({ auctionId }) => {
      if (!auctionId) return;
      socket.leave(`auction:${auctionId}`);
    });

    socket.on('place-bid', async ({ auctionId, amount, token }) => {
      try {
        if (!token) throw { status: 401, message: 'Please sign in to place a bid.' };
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);
        if (!user) throw { status: 401, message: 'User not found.' };

        const { auction, extended } = await placeBidLogic({
          auctionId,
          userId: user._id,
          amount: Number(amount),
        });

        // Broadcast the new state to everyone watching this auction
        io.to(`auction:${auctionId}`).emit('bid-update', {
          auctionId,
          currentBid: auction.currentBid,
          bidCount: auction.bidCount,
          bidderName: user.name,
          endTime: auction.endTime,
          extended,
        });

        if (extended) {
          io.to(`auction:${auctionId}`).emit('auction-extended', {
            auctionId,
            newEndTime: auction.endTime,
            reason: 'A bid was placed in the final seconds — countdown extended to prevent sniping.',
          });
        }
      } catch (err) {
        socket.emit('bid-error', { message: err.message || 'Could not place bid.' });
      }
    });
  });
}

module.exports = registerAuctionSocket;
