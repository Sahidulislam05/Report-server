const Issue = require('../models/Issue');
const User = require('../models/User');

// Helper to add timeline entry
const addTimelineEntry = async (issue, status, message, user) => {
    issue.timeline.push({
        status,
        message,
        updatedBy: user._id,
        updatedAt: new Date()
    });
};

// @desc    Create new issue
// @route   POST /api/issues
// @access  Private (Citizen)
const createIssue = async (req, res) => {
    try {
        const { title, description, category, location, images } = req.body;
        const user = await User.findById(req.user._id);

        if (user.role !== 'citizen' && user.role !== 'admin') { // Usually only citizens report? Or admins too?
            // Requirement says "Citizen submit issues". But usually admin can too. Let's allowing citizen.
            // Also check limit: Free users max 3 issues.
            if (user.role === 'citizen' && user.subscriptionStatus !== 'premium') {
                const issueCount = await Issue.countDocuments({ submittedBy: req.user._id });
                if (issueCount >= 3) {
                    return res.status(403).json({ message: 'Free limit reached. Upgrade to premium to post more.' });
                }
            }
        }

        const issue = new Issue({
            title,
            description,
            category,
            location,
            images,
            submittedBy: req.user._id,
            status: 'pending',
            priority: 'normal',
        });

        addTimelineEntry(issue, 'pending', 'Issue reported by citizen', req.user);

        const createdIssue = await issue.save();
        res.status(201).json(createdIssue);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all issues
// @route   GET /api/issues
// @access  Public (or Private? "All Issues Page... Show all issues")
// It says "All Issues Page" is accessible. Timeline access might need login? 
// "Issue Details Page (Private Route) ... Only logged-in users"
// But "All Issues Page" might be public? Requirements: "Private routes must stay logged in".
// "Home Page -> All Issues". Usually public list but private details.
// Let's assume public list but restricted details if needed.
// However, the controller can be public.
const getIssues = async (req, res) => {
    try {
        const pageSize = 10;
        const page = Number(req.query.page) || 1;

        const keyword = req.query.search ? {
            title: {
                $regex: req.query.search,
                $options: 'i',
            },
        } : {};

        const filter = { ...keyword };
        if (req.query.category) filter.category = req.query.category;
        if (req.query.status) filter.status = req.query.status;
        if (req.query.priority) filter.priority = req.query.priority;

        const count = await Issue.countDocuments(filter);
        const issues = await Issue.find(filter)
            .populate('submittedBy', 'name photoURL')
            .limit(pageSize)
            .skip(pageSize * (page - 1))
            .sort({ priority: -1, createdAt: -1 }); // Boosted (High priority) first

        res.json({ issues, page, pages: Math.ceil(count / pageSize), total: count });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get single issue
// @route   GET /api/issues/:id
// @access  Private
const getIssueById = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id)
            .populate('submittedBy', 'name email photoURL')
            .populate('assignedTo', 'name email photoURL')
            .populate('timeline.updatedBy', 'name role');

        if (issue) {
            res.json(issue);
        } else {
            res.status(404).json({ message: 'Issue not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Update issue (Citizen edit)
// @route   PATCH /api/issues/:id
// @access  Private
const updateIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);

        if (issue) {
            if (req.user.role !== 'admin' && issue.submittedBy.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized' });
            }
            // Requirements: "Edit (if logged-in user is submit this issue & status=pending)"
            if (issue.status !== 'pending' && req.user.role !== 'admin') {
                return res.status(400).json({ message: 'Cannot edit issue unless it is pending' });
            }

            issue.title = req.body.title || issue.title;
            issue.description = req.body.description || issue.description;
            issue.category = req.body.category || issue.category;
            issue.location = req.body.location || issue.location;
            if (req.body.images) issue.images = req.body.images;

            const updatedIssue = await issue.save();
            res.json(updatedIssue);
        } else {
            res.status(404).json({ message: 'Issue not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Delete issue
// @route   DELETE /api/issues/:id
// @access  Private
const deleteIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);

        if (issue) {
            if (req.user.role !== 'admin' && issue.submittedBy.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized' });
            }
            await issue.deleteOne();
            res.json({ message: 'Issue removed' });
        } else {
            res.status(404).json({ message: 'Issue not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Upvote issue
// @route   PATCH /api/issues/:id/upvote
// @access  Private
const upvoteIssue = async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (issue) {
            // Users cannot upvote their own issue
            if (issue.submittedBy.toString() === req.user._id.toString()) {
                return res.status(400).json({ message: 'Cannot upvote your own issue' });
            }

            if (issue.upvotes.includes(req.user._id)) {
                return res.status(400).json({ message: 'Already upvoted' });
            }

            issue.upvotes.push(req.user._id);
            await issue.save();
            res.json(issue);
        } else {
            res.status(404).json({ message: 'Issue not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Assign Staff (Admin)
// @route   PATCH /api/issues/:id/assign
// @access  Private/Admin
const assignStaff = async (req, res) => {
    try {
        const { staffId } = req.body;
        const issue = await Issue.findById(req.params.id);

        if (issue) {
            if (issue.assignedTo) {
                return res.status(400).json({ message: 'Already assigned' });
            }

            issue.assignedTo = staffId;
            // Status remains pending until staff starts working

            const staffUser = await User.findById(staffId);
            addTimelineEntry(issue, issue.status, `Assigned to Staff: ${staffUser.name}`, req.user);

            await issue.save();
            res.json(issue);
        } else {
            res.status(404).json({ message: 'Issue not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Update Status (Staff/Admin)
// @route   PATCH /api/issues/:id/status
// @access  Private/Staff
const updateStatus = async (req, res) => {
    try {
        const { status } = req.body; // pending, in-progress, resolved, closed, rejected
        const issue = await Issue.findById(req.params.id);

        if (issue) {
            // Verify if staff is assigned or admin
            if (req.user.role !== 'admin' && issue.assignedTo.toString() !== req.user._id.toString()) {
                return res.status(403).json({ message: 'Not authorized to update this issue' });
            }

            issue.status = status;
            addTimelineEntry(issue, status, `Status changed to ${status}`, req.user);

            await issue.save();
            res.json(issue);
        } else {
            res.status(404).json({ message: 'Issue not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Get issues by user
// @route   GET /api/issues/my-issues
// @access  Private
const getMyIssues = async (req, res) => {
    try {
        const issues = await Issue.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
        res.json(issues);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Get assigned issues (Staff)
// @route   GET /api/issues/assigned
// @access  Private/Staff
const getAssignedIssues = async (req, res) => {
    try {
        const issues = await Issue.find({ assignedTo: req.user._id }).sort({ priority: -1, createdAt: -1 });
        res.json(issues);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}


module.exports = {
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
};
