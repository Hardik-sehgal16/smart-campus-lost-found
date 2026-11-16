const express = require('express');
const { body } = require('express-validator');
const {
  createClaim,
  getClaims,
  approveClaim,
  rejectClaim,
  collectClaim,
} = require('../controllers/claimController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

router.post(
  '/claims',
  authMiddleware,
  [
    body('item').notEmpty().withMessage('Item is required'),
    body('proofDescription').trim().notEmpty().withMessage('Proof description is required'),
  ],
  createClaim
);

router.get('/claims', authMiddleware, getClaims);
router.put('/claims/:id/approve', authMiddleware, roleMiddleware('security', 'admin'), approveClaim);
router.put('/claims/:id/reject', authMiddleware, roleMiddleware('security', 'admin'), rejectClaim);
router.put('/claims/:id/collect', authMiddleware, collectClaim);

module.exports = router;
