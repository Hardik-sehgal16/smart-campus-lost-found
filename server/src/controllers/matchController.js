const Item = require('../models/Item');
const Match = require('../models/Match');
const { sendSuccess, sendError } = require('../utils/response');
const axios = require('axios');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

/**
 * Find matches for a specific item using the AI service
 */
const findMatchesForItem = async (req, res, next) => {
  try {
    const { itemId, threshold } = req.body;

    if (!itemId) {
      return sendError(res, 400, 'itemId is required');
    }

    // Get the item
    const item = await Item.findById(itemId);
    if (!item) {
      return sendError(res, 404, 'Item not found');
    }

    // Get all items of opposite type
    const oppositeType = item.reportType === 'lost' ? 'found' : 'lost';
    const candidates = await Item.find({ reportType: oppositeType }).limit(100);

    if (candidates.length === 0) {
      return sendSuccess(res, 200, { matches: [], itemId }, 'No candidates to match');
    }

    // Prepare data for AI service
    const itemData = {
      id: item._id.toString(),
      category: item.category,
      color: item.color || '',
      brand: item.brand || '',
      description: item.description,
      location: item.location,
      date: item.timestamp.toISOString(),
      type: item.reportType
    };

    const candidateData = candidates.map(c => ({
      id: c._id.toString(),
      category: c.category,
      color: c.color || '',
      brand: c.brand || '',
      description: c.description,
      location: c.location,
      date: c.timestamp.toISOString(),
      type: c.reportType
    }));

    // Call AI service
    const response = await axios.post(
      `${AI_SERVICE_URL}/api/matches/find`,
      {
        item: itemData,
        candidates: candidateData,
        threshold: threshold || 0.5
      },
      { timeout: 30000 }
    );

    const aiMatches = response.data.matches || [];

    // Save matches to database
    const savedMatches = [];
    for (const aiMatch of aiMatches) {
      const existingMatch = await Match.findOne({
        $or: [
          { lostItem: itemId, foundItem: aiMatch.candidate_id },
          { lostItem: aiMatch.candidate_id, foundItem: itemId }
        ]
      });

      if (!existingMatch) {
        const lostItem = item.reportType === 'lost' ? itemId : aiMatch.candidate_id;
        const foundItem = item.reportType === 'found' ? itemId : aiMatch.candidate_id;

        const match = new Match({
          lostItem,
          foundItem,
          imageSimilarity: aiMatch.color_match || 0,
          categoryMatch: aiMatch.category_match >= 0.8 ? true : false,
          locationMatch: aiMatch.location_proximity >= 0.8 ? true : false,
          finalScore: aiMatch.score,
          status: 'pending'
        });

        await match.save();
        savedMatches.push(match);
      }
    }

    return sendSuccess(res, 200, {
      itemId,
      totalMatches: aiMatches.length,
      savedMatches: savedMatches.length,
      matches: aiMatches.slice(0, 5) // Top 5
    }, 'Matching completed');
  } catch (error) {
    if (error.response?.status === 503) {
      return sendError(res, 503, 'AI service is currently unavailable');
    }
    next(error);
  }
};

/**
 * Trigger matching for all items
 */
const triggerGlobalMatching = async (req, res, next) => {
  try {
    const items = await Item.find({ reportType: 'lost' }).limit(50);
    const results = [];

    for (const item of items) {
      try {
        const oppositeItems = await Item.find({
          reportType: 'found'
        }).limit(100);

        if (oppositeItems.length === 0) continue;

        const itemData = {
          id: item._id.toString(),
          category: item.category,
          color: item.color || '',
          brand: item.brand || '',
          description: item.description,
          location: item.location,
          date: item.timestamp.toISOString(),
          type: item.reportType
        };

        const candidateData = oppositeItems.map(c => ({
          id: c._id.toString(),
          category: c.category,
          color: c.color || '',
          brand: c.brand || '',
          description: c.description,
          location: c.location,
          date: c.timestamp.toISOString(),
          type: c.reportType
        }));

        const response = await axios.post(
          `${AI_SERVICE_URL}/api/matches/find`,
          {
            item: itemData,
            candidates: candidateData,
            threshold: 0.5
          },
          { timeout: 30000 }
        );

        const aiMatches = response.data.matches || [];

        for (const aiMatch of aiMatches) {
          const existingMatch = await Match.findOne({
            $or: [
              { lostItem: item._id, foundItem: aiMatch.candidate_id },
              { lostItem: aiMatch.candidate_id, foundItem: item._id }
            ]
          });

          if (!existingMatch && aiMatch.score >= 0.6) {
            const match = new Match({
              lostItem: item._id,
              foundItem: aiMatch.candidate_id,
              imageSimilarity: aiMatch.color_match || 0,
              categoryMatch: aiMatch.category_match >= 0.8 ? true : false,
              locationMatch: aiMatch.location_proximity >= 0.8 ? true : false,
              finalScore: aiMatch.score,
              status: 'pending'
            });

            await match.save();
            results.push({
              itemId: item._id,
              matchCount: 1
            });
          }
        }
      } catch (itemError) {
        console.error(`Error matching item ${item._id}:`, itemError.message);
      }
    }

    return sendSuccess(res, 200, {
      itemsProcessed: items.length,
      matchesGenerated: results.length
    }, 'Global matching completed');
  } catch (error) {
    next(error);
  }
};

/**
 * Get all matches for the current user (lost and found items)
 */
const getUserMatches = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Find all items owned by user
    const userItems = await Item.find({ reportedBy: userId });
    const userItemIds = userItems.map(item => item._id);

    // Find matches where user's items are involved
    const matches = await Match.find({
      $or: [
        { lostItem: { $in: userItemIds } },
        { foundItem: { $in: userItemIds } }
      ]
    })
      .populate('lostItem', 'category description location timestamp')
      .populate('foundItem', 'category description location timestamp')
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, matches, 'User matches retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Get match details
 */
const getMatchDetails = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate('lostItem')
      .populate('foundItem');

    if (!match) {
      return sendError(res, 404, 'Match not found');
    }

    return sendSuccess(res, 200, match, 'Match details retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Confirm a match
 */
const confirmMatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return sendError(res, 404, 'Match not found');

    match.status = 'confirmed';
    await match.save();
    return sendSuccess(res, 200, match, 'Match confirmed');
  } catch (error) {
    next(error);
  }
};

/**
 * Dismiss a match
 */
const dismissMatch = async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return sendError(res, 404, 'Match not found');

    match.status = 'dismissed';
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
  getMatchDetails,
  confirmMatch,
  dismissMatch
};
