const Project = require('../models/Project');
const Issue = require('../models/Issue');
const Activity = require('../models/Activity');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardData = asyncHandler(async (req, res) => {
  const userProjects = await Project.find({
    $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
  })
    .populate('owner', 'name email avatarColor')
    .sort({ updatedAt: -1 })
    .lean();

  const projectIds = userProjects.map((p) => p._id);

  const [
    statusCounts,
    priorityCounts,
    criticalIssuesCount,
    recentIssues,
    recentActivity,
    projectIssueStats,
  ] = await Promise.all([
    Issue.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Issue.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Issue.countDocuments({
      project: { $in: projectIds },
      priority: 'Critical',
      status: { $nin: ['Resolved', 'Closed'] },
    }),
    Issue.find({ project: { $in: projectIds } })
      .populate('project', 'name key')
      .populate('assignee', 'name avatarColor')
      .populate('reporter', 'name avatarColor')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    Activity.find({ project: { $in: projectIds } })
      .populate('actor', 'name avatarColor')
      .populate('project', 'name key')
      .populate('issue', 'issueKey title')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean(),
    Issue.aggregate([
      { $match: { project: { $in: projectIds } } },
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
    ]),
  ]);

  const statusMap = new Map(statusCounts.map((s) => [s._id, s.count]));
  const totalIssues = statusCounts.reduce((acc, s) => acc + s.count, 0);
  const openIssues = (statusMap.get('Open') || 0) + (statusMap.get('Reopened') || 0);
  const inProgressIssues =
    (statusMap.get('In Progress') || 0) + (statusMap.get('In Review') || 0);
  const resolvedIssues =
    (statusMap.get('Resolved') || 0) + (statusMap.get('Closed') || 0);

  const projectStatsMap = new Map(
    projectIssueStats.map((row) => [row._id.toString(), row])
  );

  const projectProgress = userProjects.slice(0, 6).map((p) => {
    const stat = projectStatsMap.get(p._id.toString()) || { total: 0, resolved: 0 };
    return {
      _id: p._id,
      name: p.name,
      key: p.key,
      status: p.status,
      totalIssues: stat.total,
      resolvedIssues: stat.resolved,
      progress: stat.total > 0 ? Math.round((stat.resolved / stat.total) * 100) : 0,
    };
  });

  res.json({
    success: true,
    dashboard: {
      summary: {
        totalProjects: userProjects.length,
        totalIssues,
        openIssues,
        inProgressIssues,
        resolvedIssues,
        criticalIssues: criticalIssuesCount,
      },
      charts: {
        byStatus: statusCounts.map((s) => ({ name: s._id, value: s.count })),
        byPriority: priorityCounts.map((p) => ({ name: p._id, value: p.count })),
      },
      projectProgress,
      recentIssues,
      recentActivity,
    },
  });
});

module.exports = { getDashboardData };
