const express = require('express');
const {
    getAdminStats,
    getStaffStats,
    getCitizenStats
} = require('../controllers/dashboardController');
const { protect, admin, staff } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/admin', protect, admin, getAdminStats);
router.get('/staff', protect, staff, getStaffStats);
router.get('/citizen', protect, getCitizenStats);

module.exports = router;
