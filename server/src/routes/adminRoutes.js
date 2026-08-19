const express = require('express');
const { body } = require('express-validator');
const { getUsers, updateUserRole } = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/admin/users', authMiddleware, roleMiddleware('admin'), getUsers);
router.put(
  '/admin/users/:id/role',
  authMiddleware,
  roleMiddleware('admin'),
  [body('role').isIn(['student', 'security', 'admin']).withMessage('Invalid role')],
  updateUserRole
);

module.exports = router;
