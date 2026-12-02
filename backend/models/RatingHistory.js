const mongoose = require('mongoose');

const ratingHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    battleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Battle',
      required: true,
      index: true,
    },
    opponentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    previousRating: { type: Number, required: true },
    newRating: { type: Number, required: true },
    delta: { type: Number, required: true },
    expectedScore: { type: Number, required: true },
    actualScore: { type: Number, required: true }, // 1, 0.5, or 0
    kFactor: { type: Number, required: true },
    outcome: {
      type: String,
      enum: ['win', 'loss', 'draw', 'forfeit'],
      required: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

ratingHistorySchema.index({ userId: 1, battleId: 1 }, { unique: true });

module.exports = mongoose.model('RatingHistory', ratingHistorySchema);
