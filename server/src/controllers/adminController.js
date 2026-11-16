const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/response');

const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).select('-passwordHash').sort({ createdAt: -1 });
    return sendSuccess(res, 200, users, 'Users fetched successfully');
  } catch (error) {
    next(error);
  }
};

const updateUserRole = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 404, 'User not found');

    if (user._id.toString() === req.user._id.toString() && req.body.role !== 'admin') {
      return sendError(res, 400, 'You cannot remove your own admin role');
    }

    user.role = req.body.role;
    await user.save();

    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    return sendSuccess(res, 200, safeUser, 'Role updated successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, updateUserRole };
