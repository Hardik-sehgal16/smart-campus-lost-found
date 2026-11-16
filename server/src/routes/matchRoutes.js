const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const {
  findMatchesForItem,
  triggerGlobalMatching,
  getUserMatches,
  getAllMatches,
  getMatchDetails,
  confirmMatch,
  dismissMatch,
} = require('../controllers/matchController');

const router = express.Router();

// Find matches for a specific item
router.post('/matches/find', authMiddleware, findMatchesForItem);

// Trigger global matching (admin only)
router.post('/matches/trigger/global', authMiddleware, roleMiddleware('admin'), triggerGlobalMatching);

// Current user's matches
router.get('/matches/my-matches', authMiddleware, getUserMatches);

// Full moderation queue (security / admin only) — must precede "/matches/:id"
router.get('/matches', authMiddleware, roleMiddleware('security', 'admin'), getAllMatches);

// Match details
router.get('/matches/:id', authMiddleware, getMatchDetails);

// Confirm / dismiss a match (security / admin only)
router.put('/matches/:id/confirm', authMiddleware, roleMiddleware('security', 'admin'), confirmMatch);
router.put('/matches/:id/dismiss', authMiddleware, roleMiddleware('security', 'admin'), dismissMatch);

module.exports = router;
