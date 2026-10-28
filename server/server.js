require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const registerAuctionSocket = require('./sockets/auctionSocket');

const authRoutes = require('./routes/auth.routes');
const vehicleRoutes = require('./routes/vehicles.routes');
const auctionRoutes = require('./routes/auctions.routes');
const adminRoutes = require('./routes/admin.routes');
const notificationRoutes = require('./routes/notifications.routes');
const transactionRoutes = require('./routes/transactions.routes');
const priceRoutes = require('./routes/price.routes');
const statsRoutes = require('./routes/stats.routes');

const app = express();
const server = http.createServer(app);

// Permissive localhost CORS for local dev — the frontend might be opened via
// Live Server (5500), `npx serve` (3000), or any other local port.
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || /^https?:\/\/localhost(:\d+)?$/.test(origin) || /^https?:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    if (process.env.CLIENT_URL && origin === process.env.CLIENT_URL) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
};

const io = new Server(server, {
  cors: { origin: corsOptions.origin, methods: ['GET', 'POST'] },
});

// ── Middleware ──
app.use(cors(corsOptions));
app.use(express.json());
app.use(morgan('dev'));

// Serve uploaded vehicle photos as static files, e.g. /uploads/vehicles/<id>-123.jpg
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Health check ──
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// ── Routes ──
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/price-predict', priceRoutes);
app.use('/api/stats', statsRoutes);

// ── 404 + error handler ──
app.use((req, res) => res.status(404).json({ message: 'Route not found.' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

// ── Socket.IO ──
registerAuctionSocket(io);

// ── Start ──
const PORT = process.env.PORT || 5000;

async function start() {
  await connectDB();
  server.listen(PORT, () => console.log(`🚗 BidDrive API running on http://localhost:${PORT}`));
}

start();

module.exports = { app, server, io };
