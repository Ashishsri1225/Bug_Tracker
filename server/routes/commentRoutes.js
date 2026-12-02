const express = require('express');
const {
  listComments,
  addComment,
  updateComment,
  deleteComment,
} = require('../controllers/commentController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/issue/:issueId', listComments);
router.post('/issue/:issueId', addComment);
router.put('/:commentId', updateComment);
router.delete('/:commentId', deleteComment);

module.exports = router;
