const mongoose = require('mongoose');

const PROJECT_ROLES = ['Admin', 'Project Manager', 'Developer', 'Reporter'];
const PROJECT_STATUSES = ['Active', 'Archived'];

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: PROJECT_ROLES,
      default: 'Developer',
      required: true,
    },
    addedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: [true, 'Project key is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Project key must be 2 to 10 characters'],
      maxlength: [10, 'Project key must be 2 to 10 characters'],
      match: [/^[A-Z][A-Z0-9]{1,9}$/, 'Project key must start with a letter and contain only A-Z and 0-9'],
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: 'Active',
      index: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
    members: {
      type: [memberSchema],
      default: [],
    },
    issueCounter: {
      type: Number,
      default: 0,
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

projectSchema.index({ 'members.user': 1 });

module.exports = mongoose.model('Project', projectSchema);
module.exports.PROJECT_ROLES = PROJECT_ROLES;
module.exports.PROJECT_STATUSES = PROJECT_STATUSES;
