const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  reportType: {
    type: String,
    enum: ['lost', 'found'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    enum: ['electronics', 'bags', 'documents', 'accessories', 'keys', 'clothing', 'other'],
    required: true,
  },
  location: {
    type: String,
    enum: ['Library', 'Block A', 'Block B', 'Block C', 'Cafeteria', 'Sports Complex', 'Hostel', 'Parking', 'Other'],
    required: true,
  },
  timestamp: {
    type: Date,
    required: true,
  },
  images: [{ type: String }],
  imageEmbedding: [{ type: Number }],
  reportedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['open', 'matched', 'claimed', 'closed'],
    default: 'open',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Item', itemSchema);
