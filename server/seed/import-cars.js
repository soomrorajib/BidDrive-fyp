/**
 * One-time bulk import — creates 10 real vehicle listings (with linked,
 * live auctions) under a specific seller account. Pricing is generated
 * automatically using the same AI Price Predictor the live site uses
 * (server/utils/pricePredictor.js), so the numbers are internally
 * consistent with what the rest of the app would suggest.
 *
 * Photos are NOT included here — upload real photos of each actual car
 * through the site itself (Seller Dashboard → My Listings → open a
 * listing → the photo upload now saves real files, see PHOTO_UPLOAD
 * feature). Bulk-importing scraped stock photos would show pictures of
 * a *generic* 2021 Corolla, not the specific cars actually being sold.
 *
 * Run with:  node seed/import-cars.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Auction = require('../models/Auction');
const { predictPrice } = require('../utils/pricePredictor');

// ── Change this to the seller account these listings should belong to ──
const SELLER_EMAIL = 'khanalisoomrosahab@gmail.com';

const CARS = [
  { make: 'Toyota',   model: 'Corolla Altis Grande', variant: '1.8',        year: 2021, color: 'Pearl White',   mileage: 35000, transmission: 'Automatic', fuel: 'Petrol', engine: '1800cc',        city: 'Karachi',    condition: 'Excellent', durationHours: 72 },
  { make: 'Honda',    model: 'Civic Oriel',           variant: '1.5 Turbo',  year: 2022, color: 'Lunar Silver',  mileage: 18000, transmission: 'CVT',       fuel: 'Petrol', engine: '1500cc Turbo',  city: 'Lahore',     condition: 'Excellent', durationHours: 48 },
  { make: 'Suzuki',   model: 'Alto',                  variant: 'VXL AGS',    year: 2023, color: 'Solid Black',   mileage: 9000,  transmission: 'AGS',       fuel: 'Petrol', engine: '660cc',         city: 'Islamabad',  condition: 'Excellent', durationHours: 24 },
  { make: 'Suzuki',   model: 'Cultus',                variant: 'VXR',        year: 2020, color: 'Silky Silver',  mileage: 62000, transmission: 'Manual',    fuel: 'Petrol', engine: '1000cc',        city: 'Faisalabad', condition: 'Good',      durationHours: 24 },
  { make: 'KIA',      model: 'Sportage Alpha',        variant: 'AWD 2.0',    year: 2022, color: 'Aurora Black',  mileage: 25000, transmission: 'Automatic', fuel: 'Petrol', engine: '2000cc',        city: 'Karachi',    condition: 'Excellent', durationHours: 72 },
  { make: 'Hyundai',  model: 'Tucson',                variant: 'Ultimate 2.0', year: 2021, color: 'Phantom Black', mileage: 40000, transmission: 'Automatic', fuel: 'Petrol', engine: '2000cc',      city: 'Lahore',     condition: 'Good',      durationHours: 48 },
  { make: 'Toyota',   model: 'Yaris',                 variant: 'ATIV X CVT', year: 2021, color: 'Super White',   mileage: 30000, transmission: 'CVT',       fuel: 'Petrol', engine: '1500cc',        city: 'Rawalpindi', condition: 'Excellent', durationHours: 24 },
  { make: 'Honda',    model: 'City',                  variant: 'Aspire 1.5', year: 2020, color: 'Golden Brown',  mileage: 55000, transmission: 'CVT',       fuel: 'Petrol', engine: '1500cc',        city: 'Multan',     condition: 'Good',      durationHours: 24 },
  { make: 'Changan',  model: 'Alsvin',                variant: 'Lumiere DCT', year: 2023, color: 'Nebula Blue',  mileage: 12000, transmission: 'DCT',       fuel: 'Petrol', engine: '1500cc Turbo',  city: 'Faisalabad', condition: 'Excellent', durationHours: 48 },
  { make: 'MG',       model: 'HS',                    variant: '1.5 Turbo',  year: 2022, color: 'Dover White',   mileage: 20000, transmission: 'Automatic', fuel: 'Petrol', engine: '1500cc Turbo',  city: 'Karachi',    condition: 'Excellent', durationHours: 72 },
];

async function importCars() {
  await connectDB();

  const seller = await User.findOne({ email: SELLER_EMAIL.toLowerCase() });
  if (!seller) {
    console.error(`No user found with email ${SELLER_EMAIL}. Register that account on the site first, then re-run this script.`);
    process.exit(1);
  }

  console.log(`Importing 10 vehicles under seller: ${seller.name} (${seller.email})`);

  for (const car of CARS) {
    const { estimate, low, high } = predictPrice({
      make: car.make, model: car.model, year: car.year,
      mileage: car.mileage, condition: car.condition, transmission: car.transmission,
    });

    const startBid = low;
    const buyNowPrice = high;
    const increment = estimate >= 5000000 ? 100000 : 50000;

    const vehicle = await Vehicle.create({
      seller: seller._id,
      make: car.make, model: car.model, variant: car.variant, year: car.year,
      mileage: car.mileage, transmission: car.transmission, fuel: car.fuel,
      engine: car.engine, color: car.color, condition: car.condition, city: car.city,
      description: `${car.condition} condition ${car.make} ${car.model} ${car.variant}, ${car.year} model. ${fmtKm(car.mileage)} driven, well maintained.`,
      listingType: 'both',
      status: 'approved',
    });

    await Auction.create({
      vehicle: vehicle._id,
      startBid,
      currentBid: startBid,
      buyNowPrice,
      increment,
      durationHours: car.durationHours,
      endTime: new Date(Date.now() + car.durationHours * 3600 * 1000),
      status: 'live',
    });

    console.log(`  + ${car.make} ${car.model} ${car.variant} (${car.year}) — starting PKR ${startBid.toLocaleString('en-PK')}, buy now PKR ${buyNowPrice.toLocaleString('en-PK')}`);
  }

  console.log('Done. Refresh the homepage to see all 10 listings live.');
  console.log('To add real photos: sign in as the seller and re-post, or extend this script to call the /photos endpoint once you have image files on disk.');

  await mongoose.connection.close();
  process.exit(0);
}

function fmtKm(n) {
  return n.toLocaleString('en-PK') + ' km';
}

importCars().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
