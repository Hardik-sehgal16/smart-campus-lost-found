const { validationResult } = require('express-validator');
const Item = require('../models/Item');
const Match = require('../models/Match');
const Claim = require('../models/Claim');
const { sendSuccess, sendError } = require('../utils/response');

const createItem = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendError(res, 400, errors.array()[0].msg);
    }

    const item = await Item.create({
      ...req.body,
      reportedBy: req.user._id,
    });

    return sendSuccess(res, 201, item, 'Item created successfully');
  } catch (error) {
    next(error);
  }
};

const getItems = async (req, res, next) => {
  try {
    const {
      type,
      category,
      location,
      keyword,
      status,
      page = 1,
      limit = 10,
      fromDate,
      toDate,
    } = req.query;

    const query = {};

    if (type) query.reportType = type;
    if (category) query.category = category;
    if (location) query.location = location;
    // Once an item is fully collected it's closed out — drop it from the
    // general listing so the site only shows things still in play. An
    // explicit status filter (e.g. an admin looking up closed items) still
    // works normally.
    if (status) {
      query.status = status;
    } else {
      query.status = { $ne: 'closed' };
    }

    if (keyword) {
      query.$or = [
        { title: { $regex: keyword, $options: 'i' } },
        { description: { $regex: keyword, $options: 'i' } },
      ];
    }

    if (fromDate || toDate) {
      query.timestamp = {};
      if (fromDate) query.timestamp.$gte = new Date(fromDate);
      if (toDate) query.timestamp.$lte = new Date(toDate);
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      Item.find(query)
        .populate('reportedBy', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Item.countDocuments(query),
    ]);

    return sendSuccess(res, 200, {
      items,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    }, 'Items fetched successfully');
  } catch (error) {
    next(error);
  }
};

const getStats = async (req, res, next) => {
  try {
    const [byType, byCategory, byStatus, totalItems, matchAgg, claimAgg, recent] = await Promise.all([
      Item.aggregate([{ $group: { _id: '$reportType', count: { $sum: 1 } } }]),
      Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Item.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Item.countDocuments(),
      Match.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Claim.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Item.find().sort({ createdAt: -1 }).limit(5).select('title reportType category createdAt'),
    ]);

    const toMap = (rows) => rows.reduce((acc, r) => ({ ...acc, [r._id]: r.count }), {});
    const typeMap = toMap(byType);
    const statusMap = toMap(byStatus);
    const matchMap = toMap(matchAgg);
    const claimMap = toMap(claimAgg);

    const resolved = (statusMap.claimed || 0) + (matchMap.confirmed || 0);
    const reunitedRate = totalItems ? Math.round((resolved / totalItems) * 100) : 0;

    return sendSuccess(
      res,
      200,
      {
        totals: {
          items: totalItems,
          lost: typeMap.lost || 0,
          found: typeMap.found || 0,
          open: statusMap.open || 0,
          matched: statusMap.matched || 0,
          claimed: statusMap.claimed || 0,
        },
        byCategory: byCategory.map((r) => ({ category: r._id, count: r.count })),
        matches: { pending: matchMap.pending || 0, confirmed: matchMap.confirmed || 0, dismissed: matchMap.dismissed || 0 },
        claims: { pending: claimMap.pending || 0, approved: claimMap.approved || 0, rejected: claimMap.rejected || 0 },
        reunitedRate,
        recent,
      },
      'Stats fetched successfully'
    );
  } catch (error) {
    next(error);
  }
};

const getItemById = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate('reportedBy', 'name email role');

    if (!item) {
      return sendError(res, 404, 'Item not found');
    }

    return sendSuccess(res, 200, item, 'Item fetched successfully');
  } catch (error) {
    next(error);
  }
};

const updateItem = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendError(res, 400, errors.array()[0].msg);
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
      return sendError(res, 404, 'Item not found');
    }

    if (item.reportedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return sendError(res, 403, 'You can only edit your own item');
    }

    const editable = ['title', 'description', 'category', 'location', 'color', 'brand', 'timestamp', 'images'];
    editable.forEach((field) => {
      if (req.body[field] !== undefined) item[field] = req.body[field];
    });
    // Status is only opened/closed by the owner; moderation flows own the rest.
    if (req.body.status && ['open', 'closed'].includes(req.body.status)) {
      item.status = req.body.status;
    }
    await item.save();

    return sendSuccess(res, 200, item, 'Item updated successfully');
  } catch (error) {
    next(error);
  }
};

const deleteItem = async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return sendError(res, 404, 'Item not found');
    }

    if (item.reportedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return sendError(res, 403, 'You can only delete your own item');
    }

    await item.deleteOne();
    // Clean up anything that referenced it so lists don't show dangling rows.
    await Promise.all([
      Match.deleteMany({ $or: [{ lostItem: item._id }, { foundItem: item._id }] }),
      Claim.deleteMany({ item: item._id }),
    ]);
    return sendSuccess(res, 200, null, 'Item deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createItem, getItems, getStats, getItemById, updateItem, deleteItem };
