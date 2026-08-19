const { sendSuccess, sendError } = require('../utils/response');

const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return sendError(res, 400, 'No image uploaded');
    }

    const fileUrl = `/uploads/${req.file.filename}`;

    return sendSuccess(res, 200, { fileUrl }, 'Image uploaded successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadImage };
