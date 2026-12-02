const express = require('express');
const { runCode, submitCode, getPracticeHistory } = require('../controllers/practiceController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/run', protect, runCode);
router.post('/submit', protect, submitCode);
router.get('/history', protect, getPracticeHistory);

module.exports = router;
