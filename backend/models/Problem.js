const mongoose = require('mongoose');

const TOPICS = [
  'Arrays',
  'Strings',
  'Linked Lists',
  'Trees',
  'Graphs',
  'Dynamic Programming',
  'Greedy',
  'Binary Search',
  'Stack',
  'Queue',
  'Hashing',
  'Recursion',
  'Backtracking',
];

const exampleSchema = new mongoose.Schema(
  {
    input: { type: String, required: true },
    output: { type: String, required: true },
    explanation: { type: String, default: '' },
  },
  { _id: false }
);

const testCaseSchema = new mongoose.Schema(
  {
    input: { type: String, required: true }, // JSON-encoded array of arguments
    expectedOutput: { type: String, required: true }, // JSON-encoded expected return value
    displayInput: { type: String, default: '' },
  },
  { _id: false }
);

const problemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Problem slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      required: [true, 'Difficulty is required'],
      index: true,
    },
    topic: {
      type: String,
      enum: TOPICS,
      required: [true, 'Topic is required'],
      index: true,
    },
    constraints: {
      type: [String],
      default: [],
    },
    examples: {
      type: [exampleSchema],
      default: [],
    },
    visibleTestCases: {
      type: [testCaseSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one visible test case is required',
      },
    },
    hiddenTestCases: {
      type: [testCaseSchema],
      default: [],
      select: false,
    },
    supportedLanguages: {
      type: [String],
      enum: ['javascript', 'python', 'cpp', 'java'],
      default: ['javascript', 'python', 'cpp', 'java'],
    },
    functionName: {
      type: String,
      required: [true, 'Entry function name is required'],
      trim: true,
    },
    starterCode: {
      javascript: { type: String, default: '' },
      python: { type: String, default: '' },
      cpp: { type: String, default: '' },
      java: { type: String, default: '' },
    },
    timeLimit: {
      type: Number,
      default: 2000, // milliseconds
      min: 500,
    },
    memoryLimit: {
      type: Number,
      default: 256, // MB
      min: 64,
    },
    tags: {
      type: [String],
      default: [],
    },
    totalSubmissions: {
      type: Number,
      default: 0,
      min: 0,
    },
    acceptedSubmissions: {
      type: Number,
      default: 0,
      min: 0,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

problemSchema.virtual('acceptanceRate').get(function getAcceptanceRate() {
  if (!this.totalSubmissions || this.totalSubmissions === 0) {
    return null;
  }
  return Number(((this.acceptedSubmissions / this.totalSubmissions) * 100).toFixed(1));
});

problemSchema.index({ title: 'text', tags: 'text' });

module.exports = mongoose.model('Problem', problemSchema);
module.exports.TOPICS = TOPICS;
