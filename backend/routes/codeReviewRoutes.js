const express = require('express');
const {
  createCodeReview,
  getMyCodeReviews,
  getCodeReviewById,
  rerunCodeReview,
} = require('../controllers/codeReviewController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', createCodeReview);
router.get('/', getMyCodeReviews);
router.get('/:id', getCodeReviewById);
router.post('/:id/rerun', rerunCodeReview);

module.exports = router;
