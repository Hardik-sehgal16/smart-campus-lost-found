const User = require('../models/User');
const { sendSuccess } = require('../utils/response');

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
    if (!user) return sendSuccess(res, 404, 'User not found');

    user.role = req.body.role;
    await user.save();

    return sendSuccess(res, 200, user, 'Role updated successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, updateUserRole };
