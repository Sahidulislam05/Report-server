const express = require('express');
const {
    createPaymentIntent,
    savePayment,
    getPayments,
    getMyPayments
} = require('../controllers/paymentController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/create-intent', protect, createPaymentIntent);
router.post('/', protect, savePayment);
router.get('/', protect, admin, getPayments);
router.get('/my-payments', protect, getMyPayments);

module.exports = router;
