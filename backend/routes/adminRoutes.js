const express = require('express');
const {
  adminLogin,
  getAdminDashboard,
  getAdminUsers,
  getAdminUserDetail,
  updateUserStatus,
  getAdminQuestions,
  createAdminQuestion,
  updateAdminQuestion,
  togglePublishQuestion,
  deleteAdminQuestion,
  getAdminBattles,
  getAdminSubmissions,
  getAdminViolations,
  reviewViolation,
  getAdminInterviews,
  getAuditLogs,
  getPlatformSettings,
  updatePlatformSettings,
} = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/login', adminLogin);

// All routes below require authenticated ADMIN role
router.use(protect, adminOnly);

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAdminUsers);
router.get('/users/:id', getAdminUserDetail);
router.patch('/users/:id/status', updateUserStatus);

router.get('/questions', getAdminQuestions);
router.post('/questions', createAdminQuestion);
router.put('/questions/:id', updateAdminQuestion);
router.patch('/questions/:id/publish', togglePublishQuestion);
router.delete('/questions/:id', deleteAdminQuestion);

router.get('/battles', getAdminBattles);
router.get('/submissions', getAdminSubmissions);
router.get('/violations', getAdminViolations);
router.patch('/violations/:id', reviewViolation);
router.get('/interviews', getAdminInterviews);
router.get('/audit-logs', getAuditLogs);

router.get('/settings', getPlatformSettings);
router.put('/settings', updatePlatformSettings);

module.exports = router;
