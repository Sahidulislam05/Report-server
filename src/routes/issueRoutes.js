const express = require('express');
const {
    createIssue,
    getIssues,
    getIssueById,
    updateIssue,
    deleteIssue,
    upvoteIssue,
    assignStaff,
    updateStatus,
    getMyIssues,
    getAssignedIssues
} = require('../controllers/issueController');
const { protect, admin, staff } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
    .post(protect, createIssue)
    .get(getIssues);

router.route('/my-issues')
    .get(protect, getMyIssues);

router.route('/assigned')
    .get(protect, staff, getAssignedIssues);

router.route('/:id')
    .get(protect, getIssueById) // Or public? Requirement says "Private Route... Show"
    .patch(protect, updateIssue)
    .delete(protect, deleteIssue);

router.route('/:id/upvote')
    .patch(protect, upvoteIssue);

router.route('/:id/assign')
    .patch(protect, admin, assignStaff);

router.route('/:id/status')
    .patch(protect, staff, updateStatus); // Admin can access too (via staff middleware logic usually, but let's check middleware)
// Staff middleware check allows admin too? Yes: (role === 'staff' || role === 'admin')

module.exports = router;
