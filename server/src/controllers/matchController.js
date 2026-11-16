const Item = require('../models/Item');
const Match = require('../models/Match');
const { sendSuccess, sendError } = require('../utils/response');
const { findMatches: localFindMatches } = require('../utils/matcher');
const { emitToUser, emitToSecurity } = require('../sockets/notify');
const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const AI_MATCHING_THRESHOLD = Number(process.env.AI_MATCHING_THRESHOLD) || 0.5;
const AI_GLOBAL_MATCHING_THRESHOLD = Number(process.env.AI_GLOBAL_MATCHING_THRESHOLD) || 0.6;

const toAiShape = (doc) => ({
  id: doc._id.toString(),
  category: doc.category,
  color: doc.color || '',
  brand: doc.brand || '',
  description: doc.description,
  location: doc.location,
  date: doc.timestamp.toISOString(),
  type: doc.reportType,
});

/**
 * Score an item against candidates. Prefers the Python AI service; if it is
 * unreachable (common in local dev / demos) it transparently falls back to the
 * in-process JS matcher so the feature never hard-fails.
 *
 * @returns {{ matches: object[], source: 'ai-service' | 'local' }}
 */
const scoreMatches = async (itemData, candidateData, threshold) => {
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/api/matches/find`,
      { item: itemData, candidates: candidateData, threshold },
      { timeout: 8000 }
    );
    return { matches: response.data.matches || [], source: 'ai-service' };
  } catch (error) {
    console.warn(`AI service unavailable (${error.message}) — using local matcher`);
    return { matches: localFindMatches(itemData, candidateData, threshold), source: 'local' };
  }
};

const persistMatch = async (baseItem, aiMatch, source) => {
  const lostItem = baseItem.reportType === 'lost' ? baseItem._id.toString() : aiMatch.candidate_id;
  const foundItem = baseItem.reportType === 'found' ? baseItem._id.toString() : aiMatch.candidate_id;

  const existing = await Match.findOne({
    $or: [
      { lostItem, foundItem },
      { lostItem: foundItem, foundItem: lostItem },
    ],
  });
  if (existing) return null;

  const match = await Match.create({
    lostItem,
    foundItem,
    imageSimilarity: aiMatch.color_match || 0,
    categoryMatch: (aiMatch.category_match || 0) >= 0.8,
    locationMatch: (aiMatch.location_proximity || 0) >= 0.8,
    finalScore: aiMatch.score,
    componentScores: {
      category: aiMatch.category_match || 0,
      description: aiMatch.description_match || 0,
      location: aiMatch.location_proximity || 0,
      color: aiMatch.color_match || 0,
      date: aiMatch.date_proximity || 0,
      brand: aiMatch.brand_match || 0,
    },
    reason: aiMatch.reason || '',
    source,
    status: 'pending',
  });

  // Let both item owners know a candidate pairing exists.
  const populated = await Match.findById(match._id)
    .populate('lostItem', 'title category location reportedBy')
    .populate('foundItem', 'title category location reportedBy');
  [populated.lostItem, populated.foundItem].forEach((it) => {
    if (it?.reportedBy) {
      emitToUser(it.reportedBy, 'match:new', {
        matchId: match._id,
        score: match.finalScore,
        reason: match.reason,
      });
    }
  });
  emitToSecurity('match:new', { matchId: match._id, score: match.finalScore });

  return match;
};

/**
 * Find matches for a specific item.
 */
const findMatchesForItem = async (req, res, next) => {
  try {
    const { itemId, threshold } = req.body;
    if (!itemId) return sendError(res, 400, 'itemId is required');

    const item = await Item.findById(itemId);
    if (!item) return sendError(res, 404, 'Item not found');

    const oppositeType = item.reportType === 'lost' ? 'found' : 'lost';
    const candidates = await Item.find({
      reportType: oppositeType,
      status: { $in: ['open', 'matched'] },
    }).limit(100);

    if (candidates.length === 0) {
      return sendSuccess(res, 200, { matches: [], itemId, totalMatches: 0, savedMatches: 0 }, 'No candidates to match');
    }

    const { matches: aiMatches, source } = await scoreMatches(
      toAiShape(item),
      candidates.map(toAiShape),
      threshold || AI_MATCHING_THRESHOLD
    );

    const saved = [];
    for (const aiMatch of aiMatches) {
      const m = await persistMatch(item, aiMatch, source);
      if (m) saved.push(m);
    }

    return sendSuccess(
      res,
      200,
      {
        itemId,
        source,
        totalMatches: aiMatches.length,
        savedMatches: saved.length,
        matches: aiMatches.slice(0, 5),
      },
      'Matching completed'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Trigger matching for every open lost item (admin only).
 */
const triggerGlobalMatching = async (req, res, next) => {
  try {
    const lostItems = await Item.find({ reportType: 'lost', status: { $in: ['open', 'matched'] } }).limit(50);
    const foundItems = await Item.find({ reportType: 'found', status: { $in: ['open', 'matched'] } }).limit(100);

    let matchesGenerated = 0;
    let usedFallback = false;
    const foundShapes = foundItems.map(toAiShape);

    for (const item of lostItems) {
      try {
        if (foundShapes.length === 0) continue;
        const { matches, source } = await scoreMatches(
          toAiShape(item),
          foundShapes,
          AI_GLOBAL_MATCHING_THRESHOLD
        );
        if (source === 'local') usedFallback = true;
        for (const aiMatch of matches) {
          if (aiMatch.score < AI_GLOBAL_MATCHING_THRESHOLD) continue;
          const m = await persistMatch(item, aiMatch, source);
          if (m) matchesGenerated += 1;
        }
      } catch (itemError) {
        console.error(`Error matching item ${item._id}:`, itemError.message);
      }
    }

    return sendSuccess(
      res,
      200,
      {
        itemsProcessed: lostItems.length,
        matchesGenerated,
        engine: usedFallback ? 'local' : 'ai-service',
      },
      'Global matching completed'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Matches involving the current user's items.
 */
const getUserMatches = async (req, res, next) => {
  try {
    const userItems = await Item.find({ reportedBy: req.user.id }).select('_id');
    const ids = userItems.map((i) => i._id);

    const matches = await Match.find({
      $or: [{ lostItem: { $in: ids } }, { foundItem: { $in: ids } }],
    })
      .populate('lostItem', 'title category description location timestamp images status reportedBy')
      .populate('foundItem', 'title category description location timestamp images status reportedBy')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, matches, 'User matches retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Every match, for the moderation queue (security / admin only).
 */
const getAllMatches = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const matches = await Match.find(filter)
      .populate('lostItem', 'title category location timestamp images')
      .populate('foundItem', 'title category location timestamp images')
      .populate('reviewedBy', 'name')
      .sort({ status: 1, finalScore: -1 });

    return sendSuccess(res, 200, matches, 'Matches retrieved');
  } catch (error) {
    next(error);
  }
};

const getMatchDetails = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('lostItem')
      .populate('foundItem')
      .populate('reviewedBy', 'name');

    if (!match) return sendError(res, 404, 'Match not found');
    return sendSuccess(res, 200, match, 'Match details retrieved');
  } catch (error) {
    next(error);
  }
};

const confirmMatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id).populate('lostItem').populate('foundItem');
    if (!match) return sendError(res, 404, 'Match not found');

    match.status = 'confirmed';
    match.reviewedBy = req.user.id;
    await match.save();

    // Confirmed pairing → both items move to "matched", unless a claim has
    // already handed one of them over.
    await Item.updateMany(
      {
        _id: { $in: [match.lostItem?._id, match.foundItem?._id].filter(Boolean) },
        status: { $in: ['open', 'matched'] },
      },
      { status: 'matched' }
    );

    [match.lostItem, match.foundItem].forEach((it) => {
      if (it?.reportedBy) {
        emitToUser(it.reportedBy, 'match:confirmed', { matchId: match._id });
      }
    });

    return sendSuccess(res, 200, match, 'Match confirmed');
  } catch (error) {
    next(error);
  }
};

const dismissMatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return sendError(res, 404, 'Match not found');

    match.status = 'dismissed';
    match.reviewedBy = req.user.id;
    await match.save();
    return sendSuccess(res, 200, match, 'Match dismissed');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  findMatchesForItem,
  triggerGlobalMatching,
  getUserMatches,
  getAllMatches,
  getMatchDetails,
  confirmMatch,
  dismissMatch,
};
