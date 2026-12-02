const mongoose = require('mongoose');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

function getProjectMemberRole(project, userId) {
  if (!project || !userId) return null;
  const uid = userId.toString();
  if (project.owner && project.owner.toString() === uid) {
    return 'Admin';
  }
  const member = (project.members || []).find(
    (m) => m.user && (m.user._id ? m.user._id.toString() : m.user.toString()) === uid
  );
  return member ? member.role : null;
}

function isProjectMember(project, userId) {
  return getProjectMemberRole(project, userId) !== null;
}

const requireProjectMember = (paramName = 'id') =>
  asyncHandler(async (req, _res, next) => {
    const projectId = req.params[paramName] || req.body.project || req.body.projectId;
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      throw new ApiError(400, 'Invalid project ID');
    }

    const project = await Project.findById(projectId);
    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    const role = getProjectMemberRole(project, req.user._id);
    if (!role) {
      throw new ApiError(403, 'You do not have access to this project');
    }

    req.project = project;
    req.projectRole = role;
    next();
  });

const requireProjectRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.projectRole || !allowedRoles.includes(req.projectRole)) {
    return next(
      new ApiError(403, `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}`)
    );
  }
  return next();
};

module.exports = {
  getProjectMemberRole,
  isProjectMember,
  requireProjectMember,
  requireProjectRole,
};
