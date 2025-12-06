const Issue = require('../models/Issue');
const User = require('../models/User');
const Payment = require('../models/Payment');

// @desc    Get Admin Dashboard Stats
// @route   GET /api/dashboard/admin
// @access  Private/Admin
const getAdminStats = async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({ role: 'citizen' });
        const totalIssues = await Issue.countDocuments();
        const pendingIssues = await Issue.countDocuments({ status: 'pending' });
        const resolvedIssues = await Issue.countDocuments({ status: 'resolved' });
        const rejectedIssues = await Issue.countDocuments({ status: 'rejected' }); // Assuming rejected is a status

        // Sum total payments
        const payments = await Payment.find();
        const totalRevenue = payments.reduce((acc, curr) => acc + curr.amount, 0) / 100; // Assuming amount is in cents, verify? 
        // In Payment controller we stored amount. Stripe intent uses cents. 
        // Let's assume stored amount is what we received (e.g. 1000 for 10tk or usd?).
        // Payment controller: amount = Math.round(price * 100). So stored is cents.

        const latestIssues = await Issue.find().sort({ createdAt: -1 }).limit(5);

        res.json({
            totalUsers,
            totalIssues,
            pendingIssues,
            resolvedIssues,
            rejectedIssues,
            totalRevenue,
            latestIssues
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Get Staff Dashboard Stats
// @route   GET /api/dashboard/staff
// @access  Private/Staff
const getStaffStats = async (req, res) => {
    try {
        const assignedRunning = await Issue.countDocuments({
            assignedTo: req.user._id,
            status: { $in: ['in-progress', 'working'] }
        });
        const assignedResolved = await Issue.countDocuments({
            assignedTo: req.user._id,
            status: 'resolved'
        });

        // "Today's task": Issues assigned or updated today?
        // Or just total assigned count?
        const totalAssigned = await Issue.countDocuments({ assignedTo: req.user._id });

        res.json({
            assignedRunning,
            assignedResolved,
            totalAssigned
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Get Citizen Dashboard Stats
// @route   GET /api/dashboard/citizen
// @access  Private (Citizen)
const getCitizenStats = async (req, res) => {
    try {
        const totalIssues = await Issue.countDocuments({ submittedBy: req.user._id });
        const pendingIssues = await Issue.countDocuments({ submittedBy: req.user._id, status: 'pending' });
        const inProgressIssues = await Issue.countDocuments({
            submittedBy: req.user._id,
            status: { $in: ['in-progress', 'working'] }
        });
        const resolvedIssues = await Issue.countDocuments({ submittedBy: req.user._id, status: 'resolved' });

        const myPayments = await Payment.find({ user: req.user._id });
        const totalSpent = myPayments.reduce((acc, curr) => acc + curr.amount, 0) / 100;

        res.json({
            totalIssues,
            pendingIssues,
            inProgressIssues,
            resolvedIssues,
            totalSpent
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = {
    getAdminStats,
    getStaffStats,
    getCitizenStats
};
