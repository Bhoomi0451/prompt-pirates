const express = require('express');
const {
  joinMatchmaking,
  leaveMatchmaking,
  matchmakingStatus,
  createPrivateBattle,
  joinPrivateBattle,
  getActiveBattle,
  getBattleHistory,
  getBattleById,
  getBattleScorecard,
  cancelBattle,
  runBattleCode,
  submitBattleCode,
  reportViolation,
} = require('../controllers/battleController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/matchmaking/join', joinMatchmaking);
router.post('/matchmaking/leave', leaveMatchmaking);
router.get('/matchmaking/status', matchmakingStatus);

router.post('/private', createPrivateBattle);
router.post('/join/:inviteCode', joinPrivateBattle);

router.get('/active', getActiveBattle);
router.get('/history', getBattleHistory);
router.get('/:id', getBattleById);
router.get('/:id/scorecard', getBattleScorecard);
router.post('/:id/cancel', cancelBattle);
router.post('/:id/run', runBattleCode);
router.post('/:id/submit', submitBattleCode);
router.post('/:id/violation', reportViolation);

module.exports = router;
