const mongoose = require('mongoose');

const ISSUE_STATUSES = [
  'Open',
  'In Progress',
  'In Review',
  'Resolved',
  'Closed',
  'Reopened',
];

const ISSUE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

const ISSUE_SEVERITIES = ['Blocker', 'Critical', 'Major', 'Minor', 'Trivial'];

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: true }
);

const issueSchema = new mongoose.Schema(
  {
    issueKey: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: [3, 'Issue title must be at least 3 characters'],
      maxlength: [200, 'Issue title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      maxlength: [10000, 'Description cannot exceed 10000 characters'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    severity: {
      type: String,
      enum: ISSUE_SEVERITIES,
      default: 'Major',
      index: true,
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: 'Open',
      index: true,
    },
    reproductionSteps: {
      type: String,
      trim: true,
      maxlength: [5000, 'Reproduction steps cannot exceed 5000 characters'],
      default: '',
    },
    expectedResult: {
      type: String,
      trim: true,
      maxlength: [2000, 'Expected result cannot exceed 2000 characters'],
      default: '',
    },
    actualResult: {
      type: String,
      trim: true,
      maxlength: [2000, 'Actual result cannot exceed 2000 characters'],
      default: '',
    },
    environment: {
      type: String,
      trim: true,
      maxlength: [500, 'Environment info cannot exceed 500 characters'],
      default: '',
    },
    labels: {
      type: [String],
      default: [],
    },
    deadline: {
      type: Date,
      default: null,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

issueSchema.index({ title: 'text', description: 'text', issueKey: 'text', labels: 'text' });
issueSchema.index({ project: 1, status: 1, priority: 1 });
issueSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Issue', issueSchema);
module.exports.ISSUE_STATUSES = ISSUE_STATUSES;
module.exports.ISSUE_PRIORITIES = ISSUE_PRIORITIES;
module.exports.ISSUE_SEVERITIES = ISSUE_SEVERITIES;
