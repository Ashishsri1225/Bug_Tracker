const express = require('express');
const {
  listProjects,
  createProject,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  updateMemberRole,
  removeProjectMember,
} = require('../controllers/projectController');
const { requireAuth } = require('../middleware/auth');
const { requireProjectMember, requireProjectRole } = require('../middleware/rbac');

const router = express.Router();

router.use(requireAuth);

router.get('/', listProjects);
router.post('/', createProject);

router.get('/:id', requireProjectMember('id'), getProjectById);
router.put(
  '/:id',
  requireProjectMember('id'),
  requireProjectRole('Admin', 'Project Manager'),
  updateProject
);
router.delete(
  '/:id',
  requireProjectMember('id'),
  requireProjectRole('Admin'),
  deleteProject
);

router.post(
  '/:id/members',
  requireProjectMember('id'),
  requireProjectRole('Admin', 'Project Manager'),
  addProjectMember
);
router.patch(
  '/:id/members/:memberId',
  requireProjectMember('id'),
  requireProjectRole('Admin', 'Project Manager'),
  updateMemberRole
);
router.delete(
  '/:id/members/:memberId',
  requireProjectMember('id'),
  requireProjectRole('Admin', 'Project Manager'),
  removeProjectMember
);

module.exports = router;
