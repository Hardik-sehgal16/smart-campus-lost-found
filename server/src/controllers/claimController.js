const { validationResult } = require('express-validator');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const { sendSuccess, sendError } = require('../utils/response');
const { emitToUser, emitToSecurity } = require('../sockets/notify');

const createClaim = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendError(res, 400, errors.array()[0].msg);
    }

    const item = await Item.findById(req.body.item);
    if (!item) return sendError(res, 404, 'Item not found');
    // You claim a *found* item to prove it's yours — claiming one you reported
    // yourself makes no sense.
    if (item.reportType === 'found' && item.reportedBy.toString() === req.user._id.toString()) {
      return sendError(res, 400, 'You cannot claim an item you reported');
    }

    const duplicate = await Claim.findOne({
      item: req.body.item,
      claimedBy: req.user._id,
      status: 'pending',
    });
    if (duplicate) return sendError(res, 409, 'You already have a pending claim on this item');

    const claim = await Claim.create({
      ...req.body,
      claimedBy: req.user._id,
    });

    // Notify the moderation queue and the person who reported the item.
    emitToSecurity('claim:new', { claimId: claim._id, itemTitle: item.title });
    emitToUser(item.reportedBy, 'claim:new', { claimId: claim._id, itemTitle: item.title });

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

    // An approved claim hands the item over — close it and reject the rest.
    const item = await Item.findByIdAndUpdate(claim.item, { status: 'claimed' });
    await Claim.updateMany(
      { item: claim.item, _id: { $ne: claim._id }, status: 'pending' },
      { status: 'rejected', verifiedBy: req.user._id }
    );

    emitToUser(claim.claimedBy, 'claim:update', { claimId: claim._id, status: 'approved' });
    if (item) emitToUser(item.reportedBy, 'claim:update', { claimId: claim._id, status: 'approved' });

    return sendSuccess(res, 200, claim, 'Claim approved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * The claimant confirms they've physically collected the item, closing the loop.
 * Only allowed on an approved claim, by the claimant (or security/admin).
 */
const collectClaim = async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return sendError(res, 404, 'Claim not found');

    const isOwner = claim.claimedBy.toString() === req.user._id.toString();
    const isStaff = req.user.role === 'security' || req.user.role === 'admin';
    if (!isOwner && !isStaff) {
      return sendError(res, 403, 'You can only update your own claim');
    }
    if (claim.status !== 'approved') {
      return sendError(res, 400, 'Only an approved claim can be marked as collected');
    }

    claim.status = 'collected';
    claim.collectedAt = new Date();
    await claim.save();

    const item = await Item.findByIdAndUpdate(claim.item, { status: 'closed' });

    emitToUser(claim.claimedBy, 'claim:update', { claimId: claim._id, status: 'collected' });
    if (item) emitToUser(item.reportedBy, 'claim:update', { claimId: claim._id, status: 'collected' });

    return sendSuccess(res, 200, claim, 'Item marked as collected');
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

    emitToUser(claim.claimedBy, 'claim:update', { claimId: claim._id, status: 'rejected' });

    return sendSuccess(res, 200, claim, 'Claim rejected successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createClaim, getClaims, approveClaim, rejectClaim, collectClaim };
