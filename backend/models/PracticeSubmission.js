const mongoose = require('mongoose');

const testCaseResultSchema = new mongoose.Schema(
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

const practiceSubmissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
      index: true,
    },
    language: {
      type: String,
      enum: ['javascript', 'python', 'cpp', 'java'],
      required: true,
    },
    sourceCode: {
      type: String,
      required: [true, 'Source code is required'],
    },
    testCaseResults: {
      type: [testCaseResultSchema],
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
    status: {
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
    score: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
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

practiceSubmissionSchema.index({ userId: 1, submittedAt: -1 });
practiceSubmissionSchema.index({ userId: 1, problemId: 1, status: 1 });

module.exports = mongoose.model('PracticeSubmission', practiceSubmissionSchema);
