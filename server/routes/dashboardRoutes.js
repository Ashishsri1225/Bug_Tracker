const express = require('express');
const { getDashboardData } = require('../controllers/dashboardController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', getDashboardData);

module.exports = router;
