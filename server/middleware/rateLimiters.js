const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 20,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

const bidLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 30,
  message: { message: 'You are bidding too fast. Please slow down.' },
});

module.exports = { authLimiter, bidLimiter };
