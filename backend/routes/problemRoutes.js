const express = require('express');
const {
  getProblems,
  getProblemById,
  getProblemAdmin,
  createProblem,
  updateProblem,
  deleteProblem,
} = require('../controllers/problemController');
const { protect, optionalAuth, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getProblems);
router.get('/:id/admin', protect, adminOnly, getProblemAdmin);
router.get('/:id', optionalAuth, getProblemById);
router.post('/', protect, adminOnly, createProblem);
router.put('/:id', protect, adminOnly, updateProblem);
router.delete('/:id', protect, adminOnly, deleteProblem);

module.exports = router;
