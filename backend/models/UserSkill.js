const mongoose = require('mongoose');

const userSkillSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: true,
    },
    attempted: { type: Number, default: 0, min: 0 },
    solved: { type: Number, default: 0, min: 0 },
    accuracy: { type: Number, default: 0, min: 0, max: 100 },
    avgCodingScore: { type: Number, default: 0, min: 0, max: 100 },
    avgInterviewScore: { type: Number, default: 0, min: 0, max: 100 },
    battleWinRate: { type: Number, default: 0, min: 0, max: 100 },
    battlesPlayed: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
  }
);

userSkillSchema.index({ userId: 1, topic: 1 }, { unique: true });

module.exports = mongoose.model('UserSkill', userSkillSchema);
