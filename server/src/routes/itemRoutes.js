const express = require('express');
const { body } = require('express-validator');
const {
  createItem,
  getItems,
  getStats,
  getItemById,
  updateItem,
  deleteItem,
} = require('../controllers/itemController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post(
  '/items',
  authMiddleware,
  [
    body('reportType').isIn(['lost', 'found']).withMessage('reportType must be lost or found'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('category').isIn(['electronics', 'bags', 'documents', 'accessories', 'keys', 'clothing', 'other']).withMessage('Invalid category'),
    body('location').isIn(['Library', 'Block A', 'Block B', 'Block C', 'Cafeteria', 'Sports Complex', 'Hostel', 'Parking', 'Other']).withMessage('Invalid location'),
    body('timestamp').isISO8601().withMessage('Valid timestamp is required'),
    body('color').optional().trim().isLength({ max: 40 }).withMessage('Colour is too long'),
    body('brand').optional().trim().isLength({ max: 60 }).withMessage('Brand is too long'),
    body('images').isArray({ min: 1 }).withMessage('At least one photo is required'),
  ],
  createItem
);

router.get('/items', getItems);
router.get('/items/stats', getStats);
router.get('/items/:id', getItemById);

router.put(
  '/items/:id',
  authMiddleware,
  [
    body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
    body('color').optional().trim().isLength({ max: 40 }).withMessage('Colour is too long'),
    body('brand').optional().trim().isLength({ max: 60 }).withMessage('Brand is too long'),
    body('images').optional().isArray({ min: 1 }).withMessage('At least one photo is required'),
  ],
  updateItem
);

router.delete('/items/:id', authMiddleware, deleteItem);

module.exports = router;
