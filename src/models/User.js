const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        // Password is not required if using Google Sign-in
        required: function () { return !this.googleId; }
    },
    googleId: {
        type: String,
        sparse: true, // Allows multiple nulls
    },
    photoURL: {
        type: String,
        default: 'https://i.ibb.co/5GzXkwq/user.png' // Default user image
    },
    role: {
        type: String,
        enum: ['citizen', 'staff', 'admin'],
        default: 'citizen',
    },
    subscriptionStatus: {
        type: String,
        enum: ['free', 'premium'],
        default: 'free',
    },
    isBlocked: {
        type: Boolean,
        default: false,
    }
}, {
    timestamps: true,
});

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

// Encrypt password using bcrypt
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        next();
    }

    // Only hash password if it exists (might not exist for Google Auth)
    if (this.password) {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
    }
});

const User = mongoose.model('User', userSchema);
module.exports = User;
