const router = require('express').Router();
const { createVehicle, listVehicles, getVehicle, myVehicles, uploadPhotos, uploadDocuments, removePhoto } = require('../controllers/vehicleController');
const { protect, requireRole } = require('../middleware/auth');
const { uploadVehiclePhotos, uploadVehicleDocuments } = require('../middleware/upload');

router.get('/', listVehicles);
router.get('/mine', protect, requireRole('seller', 'both'), myVehicles);
router.get('/:id', getVehicle);
router.post('/', protect, requireRole('seller', 'both'), createVehicle);
router.post('/:id/photos', protect, requireRole('seller', 'both'), uploadVehiclePhotos.array('photos', 6), uploadPhotos);
router.delete('/:id/photos', protect, requireRole('seller', 'both'), removePhoto);
router.post(
  '/:id/documents',
  protect,
  requireRole('seller', 'both'),
  uploadVehicleDocuments.fields([
    { name: 'cnic', maxCount: 1 },
    { name: 'registrationBook', maxCount: 1 },
    { name: 'inspectionReport', maxCount: 1 },
  ]),
  uploadDocuments
);

module.exports = router;
