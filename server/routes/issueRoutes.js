const express = require('express');
const {
  listIssues,
  createIssue,
  getIssueById,
  updateIssue,
  uploadAttachments,
  deleteIssue,
} = require('../controllers/issueController');
const { requireAuth } = require('../middleware/auth');
const { upload } = require('../config/upload');

const router = express.Router();

router.use(requireAuth);

router.get('/', listIssues);
router.post('/', upload.array('attachments', 5), createIssue);
router.get('/:id', getIssueById);
router.put('/:id', updateIssue);
router.patch('/:id', updateIssue);
router.post('/:id/attachments', upload.array('attachments', 5), uploadAttachments);
router.delete('/:id', deleteIssue);

module.exports = router;
