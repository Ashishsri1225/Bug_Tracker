const mongoose = require('mongoose');
const Activity = require('../models/Activity');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId } = require('../utils/validators');

const listActivities = asyncHandler(async (req, res) => {
  const { projectId, issueId, page = 1, limit = 30 } = req.query;

  const userProjects = await Project.find({
    $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
  })
    .select('_id')
    .lean();

  const accessibleIds = userProjects.map((p) => p._id);
  const query = {};

  if (projectId) {
    assertObjectId(projectId, 'projectId');
    if (!accessibleIds.some((id) => id.toString() === projectId)) {
      throw new ApiError(403, 'You do not have access to this project');
    }
    query.project = new mongoose.Types.ObjectId(projectId);
  } else {
    query.project = { $in: accessibleIds };
  }

  if (issueId) {
    assertObjectId(issueId, 'issueId');
    query.issue = new mongoose.Types.ObjectId(issueId);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (pageNum - 1) * limitNum;

  const [activities, total] = await Promise.all([
    Activity.find(query)
      .populate('actor', 'name email avatarColor')
      .populate('project', 'name key')
      .populate('issue', 'issueKey title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Activity.countDocuments(query),
  ]);

  res.json({
    success: true,
    activities,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

module.exports = { listActivities };
