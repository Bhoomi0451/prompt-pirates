const express = require('express');
const {
  startInterview,
  getInterview,
  submitAnswer,
  retryEvaluation,
  completeInterview,
} = require('../controllers/interviewController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/battle/:battleId/start', startInterview);
router.get('/battle/:battleId', getInterview);
router.post('/battle/:battleId/answer', submitAnswer);
router.post('/battle/:battleId/retry', retryEvaluation);
router.post('/battle/:battleId/complete', completeInterview);

module.exports = router;
