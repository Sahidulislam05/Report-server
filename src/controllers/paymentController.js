const Payment = require('../models/Payment');
const User = require('../models/User');
const Issue = require('../models/Issue');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// @desc    Create Payment Intent
// @route   POST /api/payments/create-intent
// @access  Private
const createPaymentIntent = async (req, res) => {
    try {
        const { price } = req.body;
        // Convert to cents
        const amount = Math.round(price * 100);

        // Create a PaymentIntent with the order amount and currency
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount,
            currency: 'usd', // or 'bdt' if stripe supports and account set up
            payment_method_types: ['card'],
        });

        res.send({
            clientSecret: paymentIntent.client_secret,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Save Payment Info & Execute Action (Subscribe/Boost)
// @route   POST /api/payments
// @access  Private
const savePayment = async (req, res) => {
    try {
        const { transactionId, amount, type, issueId } = req.body;

        const payment = new Payment({
            transactionId,
            amount,
            type,
            user: req.user._id,
            issueId: issueId || null
        });

        const savedPayment = await payment.save();

        // Perform Action
        if (type === 'subscription') {
            const user = await User.findById(req.user._id);
            user.subscriptionStatus = 'premium';
            await user.save();
        } else if (type === 'boost' && issueId) {
            const issue = await Issue.findById(issueId);
            if (issue) {
                issue.priority = 'high';
                // Add timeline entry
                issue.timeline.push({
                    status: issue.status,
                    message: `Priority boosted to High (Payment: ${transactionId})`,
                    updatedBy: req.user._id,
                    updatedAt: new Date()
                });
                await issue.save();
            }
        }

        res.status(201).json(savedPayment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Get all payments (Admin)
// @route   GET /api/payments
// @access  Private/Admin
const getPayments = async (req, res) => {
    try {
        const payments = await Payment.find()
            .populate('user', 'name email')
            .populate('issueId', 'title')
            .sort({ createdAt: -1 });
        res.json(payments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// @desc    Get my payments
// @route   GET /api/payments/my-payments
// @access  Private
const getMyPayments = async (req, res) => {
    try {
        const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.json(payments);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = {
    createPaymentIntent,
    savePayment,
    getPayments,
    getMyPayments
};
