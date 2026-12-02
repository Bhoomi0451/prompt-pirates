const express = require('express');
const {
  getSkillAnalysis,
  refreshRoadmap,
  toggleRecommendation,
} = require('../controllers/skillController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/analysis', getSkillAnalysis);
router.post('/roadmap/refresh', refreshRoadmap);
router.patch('/roadmap/:id', toggleRecommendation);

module.exports = router;
