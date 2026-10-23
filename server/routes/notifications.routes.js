const router = require('express').Router();
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(50);
  res.json({ notifications });
});

router.post('/:id/read', protect, async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { unread: false },
    { new: true }
  );
  res.json({ notification: n });
});

router.post('/read-all', protect, async (req, res) => {
  await Notification.updateMany({ user: req.user._id }, { unread: false });
  res.json({ success: true });
});

module.exports = router;
