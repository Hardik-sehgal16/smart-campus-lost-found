const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const {
  findMatchesForItem,
  triggerGlobalMatching,
  getUserMatches,
  getMatchDetails,
  confirmMatch,
  dismissMatch
} = require('../controllers/matchController');

const router = express.Router();

// Find matches for a specific item
router.post('/matches/find', authMiddleware, findMatchesForItem);

// Get user's matches
router.get('/matches/my-matches', authMiddleware, getUserMatches);

// Get match details
router.get('/matches/:id', authMiddleware, getMatchDetails);

// Confirm a match (security/admin only)
router.put('/matches/:id/confirm', authMiddleware, roleMiddleware('security', 'admin'), confirmMatch);

// Dismiss a match (security/admin only)
router.put('/matches/:id/dismiss', authMiddleware, roleMiddleware('security', 'admin'), dismissMatch);

// Trigger global matching (admin only)
router.post('/matches/trigger/global', authMiddleware, roleMiddleware('admin'), triggerGlobalMatching);

module.exports = router;
