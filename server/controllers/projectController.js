const mongoose = require('mongoose');
const Project = require('../models/Project');
const Issue = require('../models/Issue');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId } = require('../utils/validators');
const { recordActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');
const { getProjectMemberRole } = require('../middleware/rbac');

const POPULATE_PROJECT = [
  { path: 'owner', select: 'name email jobTitle avatarColor' },
  { path: 'members.user', select: 'name email jobTitle avatarColor' },
];

const listProjects = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const query = {
    $or: [{ owner: req.user._id }, { 'members.user': req.user._id }],
  };

  if (status && ['Active', 'Archived'].includes(status)) {
    query.status = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$and = [{ $or: [{ name: regex }, { key: regex }, { description: regex }] }];
  }

  const projects = await Project.find(query)
    .populate(POPULATE_PROJECT)
    .sort({ updatedAt: -1 })
    .lean();

  const projectIds = projects.map((p) => p._id);
  const statsRows = await Issue.aggregate([
    { $match: { project: { $in: projectIds } } },
    {
      $group: {
        _id: '$project',
        totalIssues: { $sum: 1 },
        resolvedIssues: {
          $sum: {
            $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
          },
        },
        openIssues: {
          $sum: {
            $cond: [{ $in: ['$status', ['Open', 'Reopened']] }, 1, 0],
          },
        },
        inProgressIssues: {
          $sum: {
            $cond: [{ $in: ['$status', ['In Progress', 'In Review']] }, 1, 0],
          },
        },
        criticalIssues: {
          $sum: {
            $cond: [{ $eq: ['$priority', 'Critical'] }, 1, 0],
          },
        },
      },
    },
  ]);

  const statsMap = new Map(statsRows.map((row) => [row._id.toString(), row]));

  const enriched = projects.map((project) => {
    const stats = statsMap.get(project._id.toString()) || {
      totalIssues: 0,
      resolvedIssues: 0,
      openIssues: 0,
      inProgressIssues: 0,
      criticalIssues: 0,
    };
    const progress =
      stats.totalIssues > 0
        ? Math.round((stats.resolvedIssues / stats.totalIssues) * 100)
        : 0;
    return {
      ...project,
      currentUserRole: getProjectMemberRole(project, req.user._id),
      stats: {
        totalIssues: stats.totalIssues,
        resolvedIssues: stats.resolvedIssues,
        openIssues: stats.openIssues,
        inProgressIssues: stats.inProgressIssues,
        criticalIssues: stats.criticalIssues,
        progress,
      },
    };
  });

  res.json({
    success: true,
    projects: enriched,
  });
});

const createProject = asyncHandler(async (req, res) => {
  const { name, key, description, startDate, endDate } = req.body;

  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Project name is required');
  }
  if (!key || !String(key).trim()) {
    throw new ApiError(400, 'Project key is required (e.g. BT, CORE)');
  }

  const normalizedKey = String(key).trim().toUpperCase();
  const existing = await Project.findOne({ key: normalizedKey });
  if (existing) {
    throw new ApiError(409, `Project key "${normalizedKey}" is already in use`);
  }

  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
    throw new ApiError(400, 'End date cannot be earlier than start date');
  }

  const project = await Project.create({
    name: String(name).trim(),
    key: normalizedKey,
    description: description ? String(description).trim() : '',
    owner: req.user._id,
    startDate: startDate ? new Date(startDate) : null,
    endDate: endDate ? new Date(endDate) : null,
    members: [{ user: req.user._id, role: 'Admin' }],
  });

  await recordActivity({
    project: project._id,
    actor: req.user._id,
    action: 'PROJECT_CREATED',
    summary: `created project ${project.name} (${project.key})`,
  });

  await project.populate(POPULATE_PROJECT);

  res.status(201).json({
    success: true,
    project: {
      ...project.toJSON(),
      currentUserRole: 'Admin',
      stats: {
        totalIssues: 0,
        resolvedIssues: 0,
        openIssues: 0,
        inProgressIssues: 0,
        criticalIssues: 0,
        progress: 0,
      },
    },
  });
});

const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.project._id).populate(POPULATE_PROJECT).lean();

  const [statusCounts, priorityCounts, recentIssues, recentActivity] = await Promise.all([
    Issue.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Issue.aggregate([
      { $match: { project: project._id } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Issue.find({ project: project._id })
      .populate('reporter', 'name email avatarColor')
      .populate('assignee', 'name email avatarColor')
      .sort({ updatedAt: -1 })
      .limit(8)
      .lean(),
    Activity.find({ project: project._id })
      .populate('actor', 'name email avatarColor')
      .populate('issue', 'issueKey title')
      .sort({ createdAt: -1 })
      .limit(15)
      .lean(),
  ]);

  const totalIssues = statusCounts.reduce((acc, s) => acc + s.count, 0);
  const resolvedIssues = statusCounts
    .filter((s) => ['Resolved', 'Closed'].includes(s._id))
    .reduce((acc, s) => acc + s.count, 0);

  res.json({
    success: true,
    project: {
      ...project,
      currentUserRole: req.projectRole,
      stats: {
        totalIssues,
        resolvedIssues,
        progress: totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0,
        byStatus: statusCounts.map((s) => ({ name: s._id, value: s.count })),
        byPriority: priorityCounts.map((p) => ({ name: p._id, value: p.count })),
      },
      recentIssues,
      recentActivity,
    },
  });
});

const updateProject = asyncHandler(async (req, res) => {
  const { name, description, startDate, endDate, status, ownerId } = req.body;
  const project = req.project;

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (trimmed.length < 2) {
      throw new ApiError(400, 'Project name must be at least 2 characters');
    }
    project.name = trimmed;
  }

  if (description !== undefined) {
    project.description = String(description).trim();
  }

  if (startDate !== undefined) {
    project.startDate = startDate ? new Date(startDate) : null;
  }

  if (endDate !== undefined) {
    project.endDate = endDate ? new Date(endDate) : null;
  }

  if (project.startDate && project.endDate && project.endDate < project.startDate) {
    throw new ApiError(400, 'End date cannot be earlier than start date');
  }

  let archivedNow = false;
  if (status !== undefined) {
    if (!Project.PROJECT_STATUSES.includes(status)) {
      throw new ApiError(400, 'Invalid project status');
    }
    archivedNow = status === 'Archived' && project.status !== 'Archived';
    project.status = status;
  }

  if (ownerId !== undefined) {
    assertObjectId(ownerId, 'ownerId');
    if (req.projectRole !== 'Admin') {
      throw new ApiError(403, 'Only a project Admin can transfer project ownership');
    }
    const isMember = project.members.some((m) => m.user.toString() === ownerId);
    if (!isMember) {
      throw new ApiError(400, 'New owner must already be a member of the project');
    }
    project.owner = new mongoose.Types.ObjectId(ownerId);
    const memberEntry = project.members.find((m) => m.user.toString() === ownerId);
    if (memberEntry) {
      memberEntry.role = 'Admin';
    }
  }

  await project.save();

  await recordActivity({
    project: project._id,
    actor: req.user._id,
    action: archivedNow ? 'PROJECT_ARCHIVED' : 'PROJECT_UPDATED',
    summary: archivedNow
      ? `archived project ${project.name}`
      : `updated project ${project.name}`,
  });

  await project.populate(POPULATE_PROJECT);

  res.json({
    success: true,
    project: {
      ...project.toJSON(),
      currentUserRole: req.projectRole,
    },
  });
});

const deleteProject = asyncHandler(async (req, res) => {
  const project = req.project;
  if (project.owner.toString() !== req.user._id.toString() && req.projectRole !== 'Admin') {
    throw new ApiError(403, 'Only project Admins can delete this project');
  }

  const projectId = project._id;
  await Promise.all([
    Comment.deleteMany({ project: projectId }),
    Activity.deleteMany({ project: projectId }),
    Notification.deleteMany({ project: projectId }),
    Issue.deleteMany({ project: projectId }),
    Project.deleteOne({ _id: projectId }),
  ]);

  res.json({
    success: true,
    message: 'Project and all associated data deleted',
  });
});

const addProjectMember = asyncHandler(async (req, res) => {
  const { userId, email, role = 'Developer' } = req.body;
  const project = req.project;

  if (!Project.PROJECT_ROLES.includes(role)) {
    throw new ApiError(400, `Invalid role. Allowed: ${Project.PROJECT_ROLES.join(', ')}`);
  }

  let targetUser = null;
  if (userId) {
    assertObjectId(userId, 'userId');
    targetUser = await User.findById(userId);
  } else if (email) {
    targetUser = await User.findOne({ email: String(email).trim().toLowerCase() });
  } else {
    throw new ApiError(400, 'Either userId or email is required');
  }

  if (!targetUser) {
    throw new ApiError(404, 'User not found');
  }

  const alreadyMember = project.members.some(
    (m) => m.user.toString() === targetUser._id.toString()
  );
  if (alreadyMember) {
    throw new ApiError(409, `${targetUser.name} is already a member of this project`);
  }

  project.members.push({ user: targetUser._id, role });
  await project.save();

  await recordActivity({
    project: project._id,
    actor: req.user._id,
    action: 'MEMBER_ADDED',
    summary: `added ${targetUser.name} as ${role}`,
    metadata: { memberId: targetUser._id, role },
  });

  await createNotification({
    recipient: targetUser._id,
    actor: req.user._id,
    project: project._id,
    type: 'PROJECT_ADDED',
    message: `${req.user.name} added you to ${project.name} as ${role}`,
  });

  await project.populate(POPULATE_PROJECT);

  res.status(201).json({
    success: true,
    members: project.members,
  });
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const { memberId } = req.params;
  const { role } = req.body;
  const project = req.project;

  assertObjectId(memberId, 'memberId');
  if (!Project.PROJECT_ROLES.includes(role)) {
    throw new ApiError(400, `Invalid role. Allowed: ${Project.PROJECT_ROLES.join(', ')}`);
  }

  if (project.owner.toString() === memberId && role !== 'Admin') {
    throw new ApiError(400, 'Cannot change the project owner role away from Admin');
  }

  const member = project.members.find((m) => m.user.toString() === memberId);
  if (!member) {
    throw new ApiError(404, 'Member not found in this project');
  }

  const previousRole = member.role;
  member.role = role;
  await project.save();

  const targetUser = await User.findById(memberId).select('name');
  await recordActivity({
    project: project._id,
    actor: req.user._id,
    action: 'MEMBER_ROLE_UPDATED',
    summary: `changed ${targetUser ? targetUser.name : 'member'}'s role from ${previousRole} to ${role}`,
    metadata: { memberId, from: previousRole, to: role },
  });

  await project.populate(POPULATE_PROJECT);

  res.json({
    success: true,
    members: project.members,
  });
});

const removeProjectMember = asyncHandler(async (req, res) => {
  const { memberId } = req.params;
  const project = req.project;

  assertObjectId(memberId, 'memberId');

  if (project.owner.toString() === memberId) {
    throw new ApiError(400, 'Cannot remove the project owner');
  }

  const index = project.members.findIndex((m) => m.user.toString() === memberId);
  if (index === -1) {
    throw new ApiError(404, 'Member not found in this project');
  }

  project.members.splice(index, 1);
  await project.save();

  const targetUser = await User.findById(memberId).select('name');
  await recordActivity({
    project: project._id,
    actor: req.user._id,
    action: 'MEMBER_REMOVED',
    summary: `removed ${targetUser ? targetUser.name : 'member'} from project`,
    metadata: { memberId },
  });

  await project.populate(POPULATE_PROJECT);

  res.json({
    success: true,
    members: project.members,
  });
});

module.exports = {
  listProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  updateMemberRole,
  removeProjectMember,
};
