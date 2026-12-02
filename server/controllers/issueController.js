const mongoose = require('mongoose');
const Issue = require('../models/Issue');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const Activity = require('../models/Activity');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId, isValidObjectId, sanitizeStringArray } = require('../utils/validators');
const { getProjectMemberRole, isProjectMember } = require('../middleware/rbac');
const { recordActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

const POPULATE_ISSUE = [
  { path: 'project', select: 'name key status' },
  { path: 'reporter', select: 'name email jobTitle avatarColor' },
  { path: 'assignee', select: 'name email jobTitle avatarColor' },
];

async function getUserProjectIds(userId) {
  const projects = await Project.find({
    $or: [{ owner: userId }, { 'members.user': userId }],
  })
    .select('_id')
    .lean();
  return projects.map((p) => p._id);
}

function mapFilesToAttachments(files = []) {
  return files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    url: `/uploads/${file.filename}`,
    mimeType: file.mimetype,
    size: file.size,
  }));
}

const listIssues = asyncHandler(async (req, res) => {
  const {
    project,
    status,
    priority,
    severity,
    assignee,
    reporter,
    label,
    search,
    dateFrom,
    dateTo,
    sortBy = 'updatedAt',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = req.query;

  const accessibleProjectIds = await getUserProjectIds(req.user._id);
  const query = {};

  if (project) {
    assertObjectId(project, 'project');
    const hasAccess = accessibleProjectIds.some((id) => id.toString() === project);
    if (!hasAccess) {
      throw new ApiError(403, 'You do not have access to this project');
    }
    query.project = new mongoose.Types.ObjectId(project);
  } else {
    query.project = { $in: accessibleProjectIds };
  }

  if (status) {
    const statuses = sanitizeStringArray(status);
    if (statuses.length === 1) query.status = statuses[0];
    else if (statuses.length > 1) query.status = { $in: statuses };
  }

  if (priority) {
    const priorities = sanitizeStringArray(priority);
    if (priorities.length === 1) query.priority = priorities[0];
    else if (priorities.length > 1) query.priority = { $in: priorities };
  }

  if (severity) {
    const severities = sanitizeStringArray(severity);
    if (severities.length === 1) query.severity = severities[0];
    else if (severities.length > 1) query.severity = { $in: severities };
  }

  if (assignee) {
    if (assignee === 'unassigned') {
      query.assignee = null;
    } else {
      assertObjectId(assignee, 'assignee');
      query.assignee = new mongoose.Types.ObjectId(assignee);
    }
  }

  if (reporter) {
    assertObjectId(reporter, 'reporter');
    query.reporter = new mongoose.Types.ObjectId(reporter);
  }

  if (label) {
    query.labels = { $in: [String(label).trim()] };
  }

  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), 'i');
    query.$or = [
      { issueKey: regex },
      { title: regex },
      { description: regex },
      { labels: regex },
    ];
  }

  const allowedSortFields = new Set([
    'createdAt',
    'updatedAt',
    'priority',
    'severity',
    'status',
    'deadline',
    'issueKey',
  ]);
  const sortField = allowedSortFields.has(sortBy) ? sortBy : 'updatedAt';
  const direction = sortOrder === 'asc' ? 1 : -1;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [issues, total] = await Promise.all([
    Issue.find(query)
      .populate(POPULATE_ISSUE)
      .sort({ [sortField]: direction })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Issue.countDocuments(query),
  ]);

  res.json({
    success: true,
    issues,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

const createIssue = asyncHandler(async (req, res) => {
  const {
    project: projectId,
    title,
    description,
    priority = 'Medium',
    severity = 'Major',
    assignee,
    reproductionSteps = '',
    expectedResult = '',
    actualResult = '',
    environment = '',
    labels,
    deadline,
  } = req.body;

  assertObjectId(projectId, 'project');
  if (!title || !String(title).trim()) {
    throw new ApiError(400, 'Issue title is required');
  }
  if (!description || !String(description).trim()) {
    throw new ApiError(400, 'Issue description is required');
  }

  const projectDoc = await Project.findById(projectId);
  if (!projectDoc) {
    throw new ApiError(404, 'Project not found');
  }
  if (!isProjectMember(projectDoc, req.user._id)) {
    throw new ApiError(403, 'You must be a member of this project to report issues');
  }

  let assigneeId = null;
  if (assignee) {
    assertObjectId(assignee, 'assignee');
    if (!isProjectMember(projectDoc, assignee)) {
      throw new ApiError(400, 'Assignee must be a member of the project');
    }
    assigneeId = new mongoose.Types.ObjectId(assignee);
  }

  const updatedProject = await Project.findOneAndUpdate(
    { _id: projectDoc._id },
    { $inc: { issueCounter: 1 } },
    { new: true }
  );

  const issueKey = `${updatedProject.key}-${updatedProject.issueCounter}`;
  const attachments = mapFilesToAttachments(req.files);

  const issue = await Issue.create({
    issueKey,
    title: String(title).trim(),
    description: String(description).trim(),
    project: projectDoc._id,
    reporter: req.user._id,
    assignee: assigneeId,
    priority,
    severity,
    status: 'Open',
    reproductionSteps: String(reproductionSteps || '').trim(),
    expectedResult: String(expectedResult || '').trim(),
    actualResult: String(actualResult || '').trim(),
    environment: String(environment || '').trim(),
    labels: sanitizeStringArray(labels),
    deadline: deadline ? new Date(deadline) : null,
    attachments,
  });

  await recordActivity({
    project: projectDoc._id,
    issue: issue._id,
    actor: req.user._id,
    action: 'ISSUE_CREATED',
    summary: `created ${issue.issueKey}: ${issue.title}`,
    metadata: { priority: issue.priority, severity: issue.severity },
  });

  if (assigneeId) {
    await recordActivity({
      project: projectDoc._id,
      issue: issue._id,
      actor: req.user._id,
      action: 'ISSUE_ASSIGNED',
      summary: `assigned ${issue.issueKey}`,
      metadata: { assigneeId },
    });

    await createNotification({
      recipient: assigneeId,
      actor: req.user._id,
      project: projectDoc._id,
      issue: issue._id,
      type: 'ISSUE_ASSIGNED',
      message: `${req.user.name} assigned you to ${issue.issueKey}: ${issue.title}`,
    });
  }

  await issue.populate(POPULATE_ISSUE);

  res.status(201).json({
    success: true,
    issue,
  });
});

async function resolveIssueForUser(idOrKey, userId) {
  const filter = isValidObjectId(idOrKey)
    ? { _id: idOrKey }
    : { issueKey: String(idOrKey).toUpperCase() };

  const issue = await Issue.findOne(filter);
  if (!issue) {
    throw new ApiError(404, 'Issue not found');
  }

  const project = await Project.findById(issue.project);
  if (!project) {
    throw new ApiError(404, 'Parent project not found');
  }

  const role = getProjectMemberRole(project, userId);
  if (!role) {
    throw new ApiError(403, 'You do not have access to this issue');
  }

  return { issue, project, role };
}

const getIssueById = asyncHandler(async (req, res) => {
  const { issue, role } = await resolveIssueForUser(req.params.id, req.user._id);
  await issue.populate(POPULATE_ISSUE);

  const [comments, activities] = await Promise.all([
    Comment.find({ issue: issue._id })
      .populate('author', 'name email jobTitle avatarColor')
      .sort({ createdAt: 1 })
      .lean(),
    Activity.find({ issue: issue._id })
      .populate('actor', 'name email avatarColor')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({
    success: true,
    issue,
    currentUserRole: role,
    comments,
    activities,
  });
});

const updateIssue = asyncHandler(async (req, res) => {
  const { issue, project, role } = await resolveIssueForUser(req.params.id, req.user._id);
  const isReporterOnly = role === 'Reporter';
  const isReporterOwner = issue.reporter.toString() === req.user._id.toString();

  if (isReporterOnly && !isReporterOwner) {
    throw new ApiError(403, 'Reporters can only edit issues they created');
  }

  const {
    title,
    description,
    priority,
    severity,
    status,
    assignee,
    reproductionSteps,
    expectedResult,
    actualResult,
    environment,
    labels,
    deadline,
  } = req.body;

  if (
    isReporterOnly &&
    (status !== undefined || priority !== undefined || assignee !== undefined)
  ) {
    throw new ApiError(
      403,
      'Reporters cannot change issue status, priority, or assignee'
    );
  }

  const activitiesToRecord = [];

  if (title !== undefined) {
    const trimmed = String(title).trim();
    if (trimmed.length < 3) throw new ApiError(400, 'Title must be at least 3 characters');
    issue.title = trimmed;
  }
  if (description !== undefined) {
    const trimmed = String(description).trim();
    if (!trimmed) throw new ApiError(400, 'Description cannot be empty');
    issue.description = trimmed;
  }
  if (reproductionSteps !== undefined) issue.reproductionSteps = String(reproductionSteps).trim();
  if (expectedResult !== undefined) issue.expectedResult = String(expectedResult).trim();
  if (actualResult !== undefined) issue.actualResult = String(actualResult).trim();
  if (environment !== undefined) issue.environment = String(environment).trim();
  if (labels !== undefined) issue.labels = sanitizeStringArray(labels);
  if (deadline !== undefined) issue.deadline = deadline ? new Date(deadline) : null;

  if (priority !== undefined && priority !== issue.priority) {
    if (!Issue.ISSUE_PRIORITIES.includes(priority)) {
      throw new ApiError(400, 'Invalid priority');
    }
    const from = issue.priority;
    issue.priority = priority;
    activitiesToRecord.push({
      action: 'ISSUE_PRIORITY_CHANGED',
      summary: `changed priority of ${issue.issueKey} from ${from} to ${priority}`,
      metadata: { from, to: priority },
    });
  }

  if (severity !== undefined && severity !== issue.severity) {
    if (!Issue.ISSUE_SEVERITIES.includes(severity)) {
      throw new ApiError(400, 'Invalid severity');
    }
    const from = issue.severity;
    issue.severity = severity;
    activitiesToRecord.push({
      action: 'ISSUE_SEVERITY_CHANGED',
      summary: `changed severity of ${issue.issueKey} from ${from} to ${severity}`,
      metadata: { from, to: severity },
    });
  }

  if (status !== undefined && status !== issue.status) {
    if (!Issue.ISSUE_STATUSES.includes(status)) {
      throw new ApiError(400, 'Invalid status');
    }
    const from = issue.status;
    issue.status = status;

    if (status === 'Resolved' || status === 'Closed') {
      issue.resolvedAt = new Date();
    } else if (status === 'Reopened' || status === 'Open' || status === 'In Progress') {
      issue.resolvedAt = null;
    }

    let action = 'ISSUE_STATUS_CHANGED';
    if (status === 'Resolved') action = 'ISSUE_RESOLVED';
    else if (status === 'Reopened') action = 'ISSUE_REOPENED';

    activitiesToRecord.push({
      action,
      summary: `changed status of ${issue.issueKey} from ${from} to ${status}`,
      metadata: { from, to: status },
    });

    if (issue.assignee) {
      await createNotification({
        recipient: issue.assignee,
        actor: req.user._id,
        project: project._id,
        issue: issue._id,
        type: 'STATUS_CHANGED',
        message: `${req.user.name} moved ${issue.issueKey} to ${status}`,
      });
    }
    if (issue.reporter && issue.reporter.toString() !== (issue.assignee || '').toString()) {
      await createNotification({
        recipient: issue.reporter,
        actor: req.user._id,
        project: project._id,
        issue: issue._id,
        type: 'STATUS_CHANGED',
        message: `${req.user.name} moved ${issue.issueKey} to ${status}`,
      });
    }
  }

  if (assignee !== undefined) {
    const newAssigneeStr = assignee ? String(assignee) : null;
    const oldAssigneeStr = issue.assignee ? issue.assignee.toString() : null;
    if (newAssigneeStr !== oldAssigneeStr) {
      if (newAssigneeStr) {
        assertObjectId(newAssigneeStr, 'assignee');
        if (!isProjectMember(project, newAssigneeStr)) {
          throw new ApiError(400, 'Assignee must be a member of the project');
        }
        issue.assignee = new mongoose.Types.ObjectId(newAssigneeStr);
        await createNotification({
          recipient: issue.assignee,
          actor: req.user._id,
          project: project._id,
          issue: issue._id,
          type: 'ISSUE_ASSIGNED',
          message: `${req.user.name} assigned you to ${issue.issueKey}: ${issue.title}`,
        });
      } else {
        issue.assignee = null;
      }

      activitiesToRecord.push({
        action: 'ISSUE_ASSIGNED',
        summary: newAssigneeStr
          ? `assigned ${issue.issueKey}`
          : `unassigned ${issue.issueKey}`,
        metadata: { from: oldAssigneeStr, to: newAssigneeStr },
      });
    }
  }

  await issue.save();

  if (activitiesToRecord.length === 0) {
    activitiesToRecord.push({
      action: 'ISSUE_UPDATED',
      summary: `updated ${issue.issueKey}`,
      metadata: {},
    });
  }

  await Promise.all(
    activitiesToRecord.map((act) =>
      recordActivity({
        project: project._id,
        issue: issue._id,
        actor: req.user._id,
        ...act,
      })
    )
  );

  await issue.populate(POPULATE_ISSUE);

  res.json({
    success: true,
    issue,
  });
});

const uploadAttachments = asyncHandler(async (req, res) => {
  const { issue, role } = await resolveIssueForUser(req.params.id, req.user._id);
  if (role === 'Reporter' && issue.reporter.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only attach screenshots to your own issues');
  }

  const newFiles = mapFilesToAttachments(req.files);
  if (newFiles.length === 0) {
    throw new ApiError(400, 'Please select at least one screenshot to upload');
  }

  issue.attachments.push(...newFiles);
  await issue.save();
  await issue.populate(POPULATE_ISSUE);

  res.status(201).json({
    success: true,
    attachments: issue.attachments,
  });
});

const deleteIssue = asyncHandler(async (req, res) => {
  const { issue, role } = await resolveIssueForUser(req.params.id, req.user._id);
  const isPrivileged = ['Admin', 'Project Manager'].includes(role);
  const isOwnerReporter =
    issue.reporter.toString() === req.user._id.toString() && issue.status === 'Open';

  if (!isPrivileged && !isOwnerReporter) {
    throw new ApiError(
      403,
      'Only Admins, Project Managers, or the Reporter (while Open) can delete this issue'
    );
  }

  await Promise.all([
    Comment.deleteMany({ issue: issue._id }),
    Activity.deleteMany({ issue: issue._id }),
    Notification.deleteMany({ issue: issue._id }),
    Issue.deleteOne({ _id: issue._id }),
  ]);

  res.json({
    success: true,
    message: `Issue ${issue.issueKey} deleted`,
  });
});

module.exports = {
  listIssues,
  createIssue,
  getIssueById,
  updateIssue,
  uploadAttachments,
  deleteIssue,
  resolveIssueForUser,
};
