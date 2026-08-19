const { validationResult } = require('express-validator');
const Item = require('../models/Item');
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
    if (status) query.status = status;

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

    Object.assign(item, req.body);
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
    return sendSuccess(res, 200, null, 'Item deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createItem, getItems, getItemById, updateItem, deleteItem };
