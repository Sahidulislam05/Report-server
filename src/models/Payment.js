const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    transactionId: {
        type: String,
        required: true,
    },
    amount: {
        type: Number,
        required: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    type: {
        type: String,
        enum: ['subscription', 'boost'],
        required: true,
    },
    issueId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Issue', // Only if type is 'boost'
    },
    status: {
        type: String,
        default: 'succeeded' // Assuming we save after success
    }
}, {
    timestamps: true,
});

const Payment = mongoose.model('Payment', paymentSchema);
module.exports = Payment;
