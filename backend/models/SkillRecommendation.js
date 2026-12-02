const mongoose = require('mongoose');

const skillRecommendationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    topic: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    concepts: { type: [String], default: [] },
    recommendedProblemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Mixed'],
      default: 'Easy',
    },
    weeklyGoal: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium',
    },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    source: {
      type: String,
      enum: ['ai', 'data_driven'],
      default: 'data_driven',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SkillRecommendation', skillRecommendationSchema);
