const mongoose = require('mongoose');

const battleTestCaseResultSchema = new mongoose.Schema(
  {
    testCaseIndex: { type: Number, required: true },
    isHidden: { type: Boolean, default: false },
    passed: { type: Boolean, required: true },
    input: { type: String, default: '' },
    expectedOutput: { type: String, default: '' },
    actualOutput: { type: String, default: '' },
    error: { type: String, default: '' },
    executionTime: { type: Number, default: 0 },
  },
  { _id: false }
);

const battleSubmissionSchema = new mongoose.Schema(
  {
    battleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Battle',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sourceCode: {
      type: String,
      required: [true, 'Source code is required'],
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'cpp', 'java'],
      required: true,
    },
    testCaseResults: {
      type: [battleTestCaseResultSchema],
      default: [],
    },
    passedTestCases: {
      type: Number,
      required: true,
      min: 0,
    },
    totalTestCases: {
      type: Number,
      required: true,
      min: 0,
    },
    executionTime: {
      type: Number,
      default: 0,
    },
    memoryUsed: {
      type: Number,
      default: 0,
    },
    submissionStatus: {
      type: String,
      enum: [
        'Accepted',
        'Wrong Answer',
        'Runtime Error',
        'Time Limit Exceeded',
        'Compilation Error',
      ],
      required: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate submissions for the same user in the same battle
battleSubmissionSchema.index({ battleId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('BattleSubmission', battleSubmissionSchema);
