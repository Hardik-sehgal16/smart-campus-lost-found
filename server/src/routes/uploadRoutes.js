const express = require('express');
const upload = require('../middleware/uploadMiddleware');
const { uploadImage } = require('../controllers/uploadController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/items/upload', authMiddleware, upload.single('image'), uploadImage);

module.exports = router;
