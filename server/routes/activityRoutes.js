const express = require('express');
const { listActivities } = require('../controllers/activityController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', listActivities);

module.exports = router;
