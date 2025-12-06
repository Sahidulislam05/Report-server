const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
    status: { type: String, required: true },
    message: { type: String },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Who made the update
    updatedAt: { type: Date, default: Date.now }
});

const issueSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        required: true,
    },
    category: {
        type: String,
        required: true,
    },
    location: {
        type: String,
        required: true,
    },
    images: [{
        type: String,
    }],
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'resolved', 'closed', 'rejected'],
        default: 'pending',
    },
    priority: {
        type: String,
        enum: ['normal', 'high'],
        default: 'normal',
    },
    submittedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User', // Staff
    },
    upvotes: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    }],
    timeline: [timelineSchema],
}, {
    timestamps: true,
});

const Issue = mongoose.model('Issue', issueSchema);
module.exports = Issue;
