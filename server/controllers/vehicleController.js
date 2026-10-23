const Vehicle = require('../models/Vehicle');
const Auction = require('../models/Auction');
const path = require('path');
const fs = require('fs');
const { PHOTO_DIR } = require('../middleware/upload');

/* POST /api/vehicles — seller creates a listing (goes to 'pending' for admin approval).
   Also creates the linked Auction record right away (status: 'upcoming') using the
   pricing/duration the seller chose in the form — so once admin approves, the auction
   just needs to be flipped 'live' with a fresh countdown, instead of requiring the
   seller to come back and start it as a separate step. */
async function createVehicle(req, res) {
  try {
    const {
      startBid, reservePrice, buyNowPrice, increment, durationHours, listingType,
      ...vehicleFields
    } = req.body;

    const vehicle = await Vehicle.create({ ...vehicleFields, listingType, seller: req.user._id, status: 'pending' });

    const placeholderEndTime = new Date(Date.now() + (Number(durationHours) || 24) * 3600 * 1000);
    const auction = await Auction.create({
      vehicle: vehicle._id,
      startBid: Number(startBid) || 0,
      currentBid: Number(startBid) || 0,
      reservePrice: reservePrice ? Number(reservePrice) : undefined,
      buyNowPrice: buyNowPrice ? Number(buyNowPrice) : undefined,
      increment: Number(increment) || 50000,
      durationHours: Number(durationHours) || 24,
      endTime: placeholderEndTime, // real countdown starts when admin approves
      status: 'upcoming',
    });

    res.status(201).json({ vehicle, auction });
  } catch (err) {
    res.status(500).json({ message: 'Could not create listing.', error: err.message });
  }
}

/* GET /api/vehicles — public browse, only approved listings with their auction info */
async function listVehicles(req, res) {
  try {
    const { make, city, maxPrice, q } = req.query;
    const filter = { status: 'approved' };
    if (make) filter.make = make;
    if (city) filter.city = city;
    if (q) {
      filter.$or = [
        { make: new RegExp(q, 'i') },
        { model: new RegExp(q, 'i') },
        { city: new RegExp(q, 'i') },
      ];
    }

    const vehicles = await Vehicle.find(filter).populate('seller', 'name');
    const vehicleIds = vehicles.map((v) => v._id);
    const auctions = await Auction.find({ vehicle: { $in: vehicleIds } });

    const merged = vehicles.map((v) => {
      const auction = auctions.find((a) => String(a.vehicle) === String(v._id));
      return { vehicle: v, auction };
    });

    const filtered = maxPrice
      ? merged.filter((m) => !m.auction || m.auction.currentBid <= Number(maxPrice))
      : merged;

    res.json({ results: filtered });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch listings.', error: err.message });
  }
}

/* GET /api/vehicles/:id */
async function getVehicle(req, res) {
  try {
    const vehicle = await Vehicle.findById(req.params.id).populate('seller', 'name');
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });
    const auction = await Auction.findOne({ vehicle: vehicle._id });
    res.json({ vehicle, auction });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch vehicle.', error: err.message });
  }
}

/* GET /api/vehicles/mine — seller's own listings */
async function myVehicles(req, res) {
  try {
    const vehicles = await Vehicle.find({ seller: req.user._id }).sort('-createdAt');
    res.json({ vehicles });
  } catch (err) {
    res.status(500).json({ message: 'Could not fetch your listings.', error: err.message });
  }
}

/* POST /api/vehicles/:id/photos — upload real photos for a listing you own.
   Files land in server/uploads/vehicles and are served statically at /uploads;
   this endpoint just records their public paths on the vehicle document. */
async function uploadPhotos(req, res) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });
    if (String(vehicle.seller) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You do not own this listing.' });
    }
    if (!req.files || !req.files.length) {
      return res.status(400).json({ message: 'No photos were uploaded.' });
    }

    const newPaths = req.files.map((f) => `/uploads/vehicles/${f.filename}`);
    vehicle.photos.push(...newPaths);
    await vehicle.save();

    res.json({ vehicle });
  } catch (err) {
    res.status(500).json({ message: 'Photo upload failed.', error: err.message });
  }
}

/* POST /api/vehicles/:id/documents — upload real CNIC/registration book/inspection
   report files for a listing you own. Each field is optional and independent —
   uploading a new registration book doesn't require re-uploading the CNIC. */
async function uploadDocuments(req, res) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });
    if (String(vehicle.seller) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You do not own this listing.' });
    }
    if (!req.files || (!req.files.cnic && !req.files.registrationBook && !req.files.inspectionReport)) {
      return res.status(400).json({ message: 'No documents were uploaded.' });
    }

    if (req.files.cnic) vehicle.documents.cnic = `/uploads/documents/${req.files.cnic[0].filename}`;
    if (req.files.registrationBook) vehicle.documents.registrationBook = `/uploads/documents/${req.files.registrationBook[0].filename}`;
    if (req.files.inspectionReport) vehicle.documents.inspectionReport = `/uploads/documents/${req.files.inspectionReport[0].filename}`;
    await vehicle.save();

    res.json({ vehicle });
  } catch (err) {
    res.status(500).json({ message: 'Document upload failed.', error: err.message });
  }
}

/* DELETE /api/vehicles/:id/photos — remove one photo from a listing you own.
   Also deletes the underlying file from disk so it doesn't sit around
   unused (best-effort — an already-missing file is not treated as an error,
   which matters for exactly the situation where the DB path outlived the
   actual file, e.g. after a manual folder replace wiped /uploads). */
async function removePhoto(req, res) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found.' });
    if (String(vehicle.seller) !== String(req.user._id)) {
      return res.status(403).json({ message: 'You do not own this listing.' });
    }

    const { photoPath } = req.body;
    if (!photoPath) return res.status(400).json({ message: 'photoPath is required.' });

    vehicle.photos = vehicle.photos.filter((p) => p !== photoPath);
    await vehicle.save();

    const filePath = path.join(PHOTO_DIR, path.basename(photoPath));
    fs.unlink(filePath, () => {}); // ignore errors — file may already be gone

    res.json({ vehicle });
  } catch (err) {
    res.status(500).json({ message: 'Could not remove photo.', error: err.message });
  }
}

module.exports = { createVehicle, listVehicles, getVehicle, myVehicles, uploadPhotos, uploadDocuments, removePhoto };
