const express = require('express');
const {
  getProfile,
  updateProfile,
  getDashboardStats,
  getAnalytics,
  updatePassword,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, updatePassword);
router.get('/dashboard', protect, getDashboardStats);
router.get('/analytics', protect, getAnalytics);

module.exports = router;
