const Comment = require('../models/Comment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertObjectId } = require('../utils/validators');
const { resolveIssueForUser } = require('./issueController');
const { recordActivity } = require('../services/activityService');
const { createNotification } = require('../services/notificationService');

const listComments = asyncHandler(async (req, res) => {
  const { issue } = await resolveIssueForUser(req.params.issueId, req.user._id);
  const comments = await Comment.find({ issue: issue._id })
    .populate('author', 'name email jobTitle avatarColor')
    .sort({ createdAt: 1 })
    .lean();

  res.json({
    success: true,
    comments,
  });
});

const addComment = asyncHandler(async (req, res) => {
  const { body } = req.body;
  if (!body || !String(body).trim()) {
    throw new ApiError(400, 'Comment body cannot be empty');
  }

  const { issue, project } = await resolveIssueForUser(req.params.issueId, req.user._id);

  const comment = await Comment.create({
    issue: issue._id,
    project: project._id,
    author: req.user._id,
    body: String(body).trim(),
  });

  await recordActivity({
    project: project._id,
    issue: issue._id,
    actor: req.user._id,
    action: 'COMMENT_ADDED',
    summary: `commented on ${issue.issueKey}`,
  });

  const recipients = new Set();
  if (issue.assignee) recipients.add(issue.assignee.toString());
  if (issue.reporter) recipients.add(issue.reporter.toString());

  await Promise.all(
    [...recipients].map((recipientId) =>
      createNotification({
        recipient: recipientId,
        actor: req.user._id,
        project: project._id,
        issue: issue._id,
        type: 'COMMENT_ADDED',
        message: `${req.user.name} commented on ${issue.issueKey}`,
      })
    )
  );

  await comment.populate('author', 'name email jobTitle avatarColor');

  res.status(201).json({
    success: true,
    comment,
  });
});

const updateComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  const { body } = req.body;
  assertObjectId(commentId, 'commentId');

  if (!body || !String(body).trim()) {
    throw new ApiError(400, 'Comment body cannot be empty');
  }

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  const { issue, project } = await resolveIssueForUser(comment.issue, req.user._id);

  if (comment.author.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own comments');
  }

  comment.body = String(body).trim();
  comment.isEdited = true;
  comment.editedAt = new Date();
  await comment.save();

  await recordActivity({
    project: project._id,
    issue: issue._id,
    actor: req.user._id,
    action: 'COMMENT_EDITED',
    summary: `edited a comment on ${issue.issueKey}`,
  });

  await comment.populate('author', 'name email jobTitle avatarColor');

  res.json({
    success: true,
    comment,
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  const { commentId } = req.params;
  assertObjectId(commentId, 'commentId');

  const comment = await Comment.findById(commentId);
  if (!comment) {
    throw new ApiError(404, 'Comment not found');
  }

  const { issue, project, role } = await resolveIssueForUser(comment.issue, req.user._id);
  const isAuthor = comment.author.toString() === req.user._id.toString();
  const isPrivileged = ['Admin', 'Project Manager'].includes(role);

  if (!isAuthor && !isPrivileged) {
    throw new ApiError(403, 'You can only delete your own comments');
  }

  await Comment.deleteOne({ _id: comment._id });

  await recordActivity({
    project: project._id,
    issue: issue._id,
    actor: req.user._id,
    action: 'COMMENT_DELETED',
    summary: `deleted a comment on ${issue.issueKey}`,
  });

  res.json({
    success: true,
    message: 'Comment deleted',
  });
});

module.exports = {
  listComments,
  addComment,
  updateComment,
  deleteComment,
};
