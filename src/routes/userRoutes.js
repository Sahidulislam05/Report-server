const express = require('express');
const {
    getUserProfile,
    updateUserProfile,
    getUsers,
    deleteUser,
    toggleBlockUser,
    getStaffs,
    addStaff,
    updateStaff
} = require('../controllers/userController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
    .get(protect, admin, getUsers);

router.route('/profile')
    .get(protect, getUserProfile)
    .patch(protect, updateUserProfile);

router.route('/staff')
    .get(protect, admin, getStaffs)
    .post(protect, admin, addStaff);

router.route('/staff/:id')
    .patch(protect, admin, updateStaff);

router.route('/:id')
    .delete(protect, admin, deleteUser);

router.route('/:id/block')
    .patch(protect, admin, toggleBlockUser);

module.exports = router;
