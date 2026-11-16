const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  lostItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true,
  },
  foundItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true,
  },
  imageSimilarity: {
    type: Number,
    required: true,
  },
  categoryMatch: {
    type: Boolean,
    required: true,
  },
  locationMatch: {
    type: Boolean,
    required: true,
  },
  finalScore: {
    type: Number,
    required: true,
  },
  // Per-component breakdown (0-1) so the UI can explain *why* two items matched.
  componentScores: {
    category: { type: Number, default: 0 },
    description: { type: Number, default: 0 },
    location: { type: Number, default: 0 },
    color: { type: Number, default: 0 },
    date: { type: Number, default: 0 },
    brand: { type: Number, default: 0 },
  },
  reason: {
    type: String,
    default: '',
  },
  // Which engine produced the score — 'ai-service' or the local JS fallback.
  source: {
    type: String,
    enum: ['ai-service', 'local'],
    default: 'local',
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'dismissed'],
    default: 'pending',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

matchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });
matchSchema.index({ status: 1, finalScore: -1 });

module.exports = mongoose.model('Match', matchSchema);
