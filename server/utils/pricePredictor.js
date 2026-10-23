/**
 * BidDrive Price Predictor
 * ------------------------
 * A transparent, rule-based estimator — not a trained ML model. Given the
 * scope of an FYP prototype (and no historical sales dataset to train on),
 * this uses a documented depreciation formula anchored to reference
 * showroom prices instead. It's built to be swapped for a real trained
 * model later (e.g. a regression trained on actual BidDrive transaction
 * history once there's enough data) without changing the API contract —
 * callers just get { estimate, low, high } either way.
 *
 * Formula, in plain terms:
 *   1. Start from a reference base price for the make/model.
 *   2. Apply compounding annual depreciation for the vehicle's age.
 *   3. Adjust up/down based on mileage vs. what's expected for that age.
 *   4. Adjust for condition (Excellent/Good/Fair/Poor).
 *   5. Small adjustment for transmission type.
 *   6. Return a point estimate plus a ±range, since any such estimate is
 *      inherently approximate.
 */
const { lookupBasePrice } = require('./priceData');

const ANNUAL_DEPRECIATION = 0.06; // ~6%/year — Pakistan's used-car market depreciates
                                    // much slower than global norms (PKR currency
                                    // effects + import restrictions keep used prices
                                    // high); calibrated against realistic reference points
const EXPECTED_KM_PER_YEAR = 15000;
const MAX_MILEAGE_ADJUSTMENT = 0.15; // cap mileage's swing at ±15%

const CONDITION_MULTIPLIER = {
  excellent: 1.05,
  good: 1.0,
  fair: 0.9,
  poor: 0.75,
};

const TRANSMISSION_ADJUSTMENT = {
  automatic: 1.03,
  cvt: 1.03,
  dct: 1.03,
  manual: 1.0,
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

/**
 * @param {Object} vehicle
 * @param {string} vehicle.make
 * @param {string} vehicle.model
 * @param {number} vehicle.year
 * @param {number} vehicle.mileage
 * @param {string} [vehicle.condition]     'Excellent' | 'Good' | 'Fair' | 'Poor'
 * @param {string} [vehicle.transmission]  'Automatic' | 'Manual' | 'CVT' | ...
 * @returns {{ estimate: number, low: number, high: number, basePrice: number,
 *             matchedModel: boolean, ageYears: number, breakdown: object }}
 */
function predictPrice({ make, model, year, mileage, condition, transmission }) {
  const currentYear = new Date().getFullYear();
  const ageYears = clamp(currentYear - Number(year || currentYear), 0, 30);

  const { basePrice, matched } = lookupBasePrice(make, model);

  // 1. Age-based depreciation (compounding)
  const depreciationFactor = Math.pow(1 - ANNUAL_DEPRECIATION, ageYears);
  let price = basePrice * depreciationFactor;

  // 2. Mileage adjustment relative to what's "normal" for the vehicle's age
  const expectedMileage = EXPECTED_KM_PER_YEAR * Math.max(ageYears, 1);
  const mileageDelta = (Number(mileage || expectedMileage) - expectedMileage) / expectedMileage;
  const mileageAdjustment = 1 - clamp(mileageDelta, -1, 1) * MAX_MILEAGE_ADJUSTMENT;
  price *= mileageAdjustment;

  // 3. Condition
  const conditionKey = String(condition || 'good').toLowerCase();
  const conditionMultiplier = CONDITION_MULTIPLIER[conditionKey] ?? 1.0;
  price *= conditionMultiplier;

  // 4. Transmission
  const transKey = String(transmission || 'manual').toLowerCase();
  const transMultiplier = TRANSMISSION_ADJUSTMENT[transKey] ?? 1.0;
  price *= transMultiplier;

  // Round to nearest 10,000 PKR for a cleaner, more realistic-looking number
  const estimate = Math.round(price / 10000) * 10000;
  const low = Math.round((estimate * 0.92) / 10000) * 10000;
  const high = Math.round((estimate * 1.08) / 10000) * 10000;

  return {
    estimate,
    low,
    high,
    basePrice,
    matchedModel: matched,
    ageYears,
    breakdown: {
      depreciationFactor: Number(depreciationFactor.toFixed(3)),
      mileageAdjustment: Number(mileageAdjustment.toFixed(3)),
      conditionMultiplier,
      transMultiplier,
    },
  };
}

module.exports = { predictPrice };
