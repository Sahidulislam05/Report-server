const User = require('../models/User');
const bcrypt = require('bcryptjs');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            photoURL: user.photoURL,
            subscriptionStatus: user.subscriptionStatus,
            isBlocked: user.isBlocked,
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Update user profile
// @route   PATCH /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
    const user = await User.findById(req.user._id);

    if (user) {
        user.name = req.body.name || user.name;
        user.photoURL = req.body.photoURL || user.photoURL;
        // user.email = req.body.email || user.email; // Usually verified email shouldn't change easily

        if (req.body.password) {
            // password hashing handled in model pre-save
            user.password = req.body.password;
        }

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser._id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
            photoURL: updatedUser.photoURL,
            subscriptionStatus: updatedUser.subscriptionStatus,
        });
    } else {
        res.status(404).json({ message: 'User not found' });
    }
};

// @desc    Get all users (citizens)
// @route   GET /api/users
// @access  Private/Admin
const getUsers = async (req, res) => {
    try {
        // Filter by role if needed, e.g., ?role=citizen
        const filter = {};
        if (req.query.role) {
            filter.role = req.query.role;
        }

        const users = await User.find(filter).select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Get all staff
// @route   GET /api/users/staff
// @access  Private/Admin
const getStaffs = async (req, res) => {
    try {
        const staffs = await User.find({ role: 'staff' }).select('-password');
        res.json(staffs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Add Staff
// @route   POST /api/users/staff
// @access  Private/Admin
const addStaff = async (req, res) => {
    try {
        const { name, email, password, photoURL } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const user = await User.create({
            name,
            email,
            password,
            photoURL: photoURL || 'https://i.ibb.co/5GzXkwq/user.png',
            role: 'staff'
        });

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Update Staff
// @route   PATCH /api/users/staff/:id
// @access  Private/Admin
const updateStaff = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user && user.role === 'staff') {
            user.name = req.body.name || user.name;
            user.email = req.body.email || user.email;
            // Don't update password here for simplicity unless requested
            user.photoURL = req.body.photoURL || user.photoURL;

            const updatedUser = await user.save();
            res.json(updatedUser);
        } else {
            res.status(404).json({ message: 'Staff not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}


// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
const deleteUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);

        if (user) {
            await user.deleteOne();
            res.json({ message: 'User removed' });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Block/Unblock user
// @route   PATCH /api/users/:id/block
// @access  Private/Admin
const toggleBlockUser = async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (user) {
            user.isBlocked = !user.isBlocked;
            await user.save();
            res.json({ message: `User ${user.isBlocked ? 'blocked' : 'unblocked'}`, isBlocked: user.isBlocked });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = {
    getUserProfile,
    updateUserProfile,
    getUsers,
    deleteUser,
    toggleBlockUser,
    getStaffs,
    addStaff,
    updateStaff
};
