const { validationResult } = require('express-validator');
const Claim = require('../models/Claim');
const { sendSuccess, sendError } = require('../utils/response');

const createClaim = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendError(res, 400, errors.array()[0].msg);
    }

    const claim = await Claim.create({
      ...req.body,
      claimedBy: req.user._id,
    });

    return sendSuccess(res, 201, claim, 'Claim submitted successfully');
  } catch (error) {
    next(error);
  }
};

const getClaims = async (req, res, next) => {
  try {
    const query = req.user.role === 'student' ? { claimedBy: req.user._id } : {};
    const claims = await Claim.find(query)
      .populate('item')
      .populate('claimedBy', 'name email role')
      .populate('verifiedBy', 'name email role')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, claims, 'Claims fetched successfully');
  } catch (error) {
    next(error);
  }
};

const approveClaim = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return sendError(res, 404, 'Claim not found');

    claim.status = 'approved';
    claim.verifiedBy = req.user._id;
    await claim.save();

    return sendSuccess(res, 200, claim, 'Claim approved successfully');
  } catch (error) {
    next(error);
  }
};

const rejectClaim = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return sendError(res, 404, 'Claim not found');

    claim.status = 'rejected';
    claim.verifiedBy = req.user._id;
    await claim.save();

    return sendSuccess(res, 200, claim, 'Claim rejected successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createClaim, getClaims, approveClaim, rejectClaim };
