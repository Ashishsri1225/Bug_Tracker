const mongoose = require('mongoose');
const Project = require('../models/Project');
const Issue = require('../models/Issue');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId } = require('../utils/validators');

const getAnalytics = asyncHandler(async (req, res) => {
  const { projectId, days = 30 } = req.query;

  const userProjects = await Project.find({
    $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
  })
    .select('_id name key')
    .lean();

  let targetProjectIds = userProjects.map((p) => p._id);

  if (projectId) {
    assertObjectId(projectId, 'projectId');
    const allowed = targetProjectIds.some((id) => id.toString() === projectId);
    if (!allowed) {
      throw new ApiError(403, 'You do not have access to this project');
    }
    targetProjectIds = [new mongoose.Types.ObjectId(projectId)];
  }

  const windowDays = Math.min(365, Math.max(7, Number(days) || 30));
  const sinceDate = new Date();
  sinceDate.setDate(sinceDate.getDate() - windowDays);

  const matchScope = { project: { $in: targetProjectIds } };

  const [
    byStatus,
    byPriority,
    bySeverity,
    createdOverTime,
    resolvedOverTime,
    developerWorkload,
    projectProgressRaw,
  ] = await Promise.all([
    Issue.aggregate([
      { $match: matchScope },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Issue.aggregate([
      { $match: matchScope },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Issue.aggregate([
      { $match: matchScope },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Issue.aggregate([
      { $match: { ...matchScope, createdAt: { $gte: sinceDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Issue.aggregate([
      {
        $match: {
          ...matchScope,
          resolvedAt: { $ne: null, $gte: sinceDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Issue.aggregate([
      { $match: { ...matchScope, assignee: { $ne: null } } },
      {
        $group: {
          _id: '$assignee',
          totalAssigned: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 0, 1],
            },
          },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1,
          name: '$user.name',
          totalAssigned: 1,
          active: 1,
          resolved: 1,
        },
      },
      { $sort: { totalAssigned: -1 } },
      { $limit: 12 },
    ]),
    Issue.aggregate([
      { $match: matchScope },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'projects',
          localField: '_id',
          foreignField: '_id',
          as: 'project',
        },
      },
      { $unwind: '$project' },
      {
        $project: {
          _id: 1,
          name: '$project.name',
          key: '$project.key',
          total: 1,
          resolved: 1,
          progress: {
            $cond: [
              { $gt: ['$total', 0] },
              { $round: [{ $multiply: [{ $divide: ['$resolved', '$total'] }, 100] }, 0] },
              0,
            ],
          },
        },
      },
      { $sort: { total: -1 } },
    ]),
  ]);

  res.json({
    success: true,
    analytics: {
      byStatus: byStatus.map((item) => ({ name: item._id, value: item.count })),
      byPriority: byPriority.map((item) => ({ name: item._id, value: item.count })),
      bySeverity: bySeverity.map((item) => ({ name: item._id, value: item.count })),
      createdOverTime: createdOverTime.map((item) => ({ date: item._id, count: item.count })),
      resolvedOverTime: resolvedOverTime.map((item) => ({ date: item._id, count: item.count })),
      developerWorkload,
      projectResolutionProgress: projectProgressRaw,
    },
  });
});

module.exports = { getAnalytics };
