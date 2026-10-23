const router = require('express').Router();
const { predict } = require('../controllers/priceController');

router.post('/', predict);

module.exports = router;
