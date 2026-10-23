/**
 * Reference base prices — approximate current-model showroom prices (PKR)
 * for popular vehicles in the Pakistani market. This is the anchor the
 * predictor depreciates from; it is NOT live market data (there's no
 * scraping/API feed here), so treat estimates as a starting reference
 * point for negotiation, not an appraisal.
 *
 * Update these numbers periodically to keep estimates realistic — prices
 * shift with import duty changes and PKR exchange rate movements.
 */
const BASE_PRICES = [
  // Suzuki
  { make: 'suzuki', model: 'alto',    basePrice: 2300000 },
  { make: 'suzuki', model: 'wagon r', basePrice: 2700000 },
  { make: 'suzuki', model: 'wagonr',  basePrice: 2700000 },
  { make: 'suzuki', model: 'cultus',  basePrice: 3300000 },
  { make: 'suzuki', model: 'swift',   basePrice: 3700000 },
  { make: 'suzuki', model: 'bolan',   basePrice: 2100000 },
  { make: 'suzuki', model: 'ravi',    basePrice: 2000000 },

  // Toyota
  { make: 'toyota', model: 'yaris',   basePrice: 4700000 },
  { make: 'toyota', model: 'corolla', basePrice: 6000000 },
  { make: 'toyota', model: 'camry',   basePrice: 13500000 },
  { make: 'toyota', model: 'fortuner',basePrice: 15500000 },
  { make: 'toyota', model: 'hilux',   basePrice: 10500000 },
  { make: 'toyota', model: 'prado',   basePrice: 22000000 },
  { make: 'toyota', model: 'revo',    basePrice: 11000000 },

  // Honda
  { make: 'honda', model: 'city',   basePrice: 4900000 },
  { make: 'honda', model: 'civic',  basePrice: 7600000 },
  { make: 'honda', model: 'br-v',   basePrice: 6100000 },
  { make: 'honda', model: 'brv',    basePrice: 6100000 },

  // KIA
  { make: 'kia', model: 'picanto',  basePrice: 3500000 },
  { make: 'kia', model: 'sportage', basePrice: 9700000 },
  { make: 'kia', model: 'sorento',  basePrice: 14500000 },
  { make: 'kia', model: 'stonic',   basePrice: 6600000 },

  // Hyundai
  { make: 'hyundai', model: 'tucson',  basePrice: 9200000 },
  { make: 'hyundai', model: 'elantra', basePrice: 7100000 },
  { make: 'hyundai', model: 'sonata',  basePrice: 10800000 },

  // Changan
  { make: 'changan', model: 'alsvin', basePrice: 4300000 },
  { make: 'changan', model: 'karvaan',basePrice: 2600000 },
  { make: 'changan', model: 'oshan',  basePrice: 6800000 },

  // MG
  { make: 'mg', model: 'zs', basePrice: 7600000 },
  { make: 'mg', model: 'hs', basePrice: 9700000 },

  // Proton
  { make: 'proton', model: 'saga', basePrice: 4100000 },
  { make: 'proton', model: 'x70',  basePrice: 8800000 },
];

// Fallback if make/model isn't in the table — a mid-range generic sedan price.
const DEFAULT_BASE_PRICE = 4000000;

function normalize(str) {
  return String(str || '').toLowerCase().trim();
}

/** Finds the closest base-price match for a make/model, or falls back to a default. */
function lookupBasePrice(make, model) {
  const nMake = normalize(make);
  const nModel = normalize(model);

  // Exact make+model match first
  let match = BASE_PRICES.find(
    (r) => r.make === nMake && (nModel.includes(r.model) || r.model.includes(nModel))
  );
  if (match) return { basePrice: match.basePrice, matched: true };

  // Fall back to any entry for the same make (rough approximation)
  match = BASE_PRICES.find((r) => r.make === nMake);
  if (match) return { basePrice: match.basePrice, matched: false };

  return { basePrice: DEFAULT_BASE_PRICE, matched: false };
}

module.exports = { BASE_PRICES, DEFAULT_BASE_PRICE, lookupBasePrice };
