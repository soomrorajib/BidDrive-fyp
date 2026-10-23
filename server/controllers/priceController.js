const { predictPrice } = require('../utils/pricePredictor');

/* POST /api/price-predict — public, no auth needed (used while filling the listing form) */
function predict(req, res) {
  try {
    const { make, model, year, mileage, condition, transmission } = req.body;
    if (!make || !model || !year) {
      return res.status(400).json({ message: 'make, model, and year are required.' });
    }

    const result = predictPrice({ make, model, year, mileage, condition, transmission });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Could not generate price estimate.', error: err.message });
  }
}

module.exports = { predict };
