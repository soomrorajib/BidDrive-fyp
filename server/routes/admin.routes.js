const router = require('express').Router();
const admin = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect, requireRole('admin'));

router.get('/stats', admin.getStats);
router.get('/pending-listings', admin.getPendingListings);
router.post('/listings/:id/approve', admin.approveListing);
router.post('/listings/:id/reject', admin.rejectListing);
router.get('/users', admin.getUsers);
router.post('/users/:id/suspend', admin.suspendUser);
router.get('/disputes', admin.getDisputes);
router.post('/disputes/:id/resolve', admin.resolveDispute);
router.get('/vehicles', admin.getAllVehicles);
router.delete('/vehicles/:id', admin.deleteVehicle);

module.exports = router;
