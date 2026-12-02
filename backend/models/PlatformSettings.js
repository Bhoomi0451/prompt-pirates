const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    defaultBattleDuration: {
      type: Number,
      default: 1800, // 30 mins in seconds
      min: 60,
      max: 7200,
    },
    maxTabViolations: {
      type: Number,
      default: 3,
      min: 1,
      max: 10,
    },
    codingScoreWeight: {
      type: Number,
      default: 60,
      min: 10,
      max: 90,
    },
    interviewScoreWeight: {
      type: Number,
      default: 40,
      min: 10,
      max: 90,
    },
    eloKFactor: {
      type: Number,
      default: 32,
      min: 8,
      max: 64,
    },
    eloForfeitPolicy: {
      type: String,
      enum: ['standard', 'penalty', 'no_change'],
      default: 'standard',
    },
    supportedLanguages: {
      type: [String],
      enum: ['javascript', 'python', 'cpp', 'java'],
      default: ['javascript', 'python', 'cpp', 'java'],
    },
    difficultySettings: {
      Easy: { timeLimit: { type: Number, default: 2000 }, memoryLimit: { type: Number, default: 256 } },
      Medium: { timeLimit: { type: Number, default: 2500 }, memoryLimit: { type: Number, default: 256 } },
      Hard: { timeLimit: { type: Number, default: 3000 }, memoryLimit: { type: Number, default: 512 } },
    },
  },
  {
    timestamps: true,
  }
);

platformSettingsSchema.statics.getGlobal = async function getGlobal() {
  let doc = await this.findOne({ key: 'global' });
  if (!doc) {
    doc = await this.create({ key: 'global' });
  }
  return doc;
};

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
