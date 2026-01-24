const mongoose = require('mongoose');

const studentRequestSchema = new mongoose.Schema({
    firstName: String,
    lastName: String,
    gradeLevel: String,
    section: String,
    academicYear: String,
    gender: String,
    dateOfBirth: Date,
    contactNumber: String,
    parentName: String,
    parentContact: String,
    address: String,

    requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    }

}, { timestamps: true });

module.exports = mongoose.model('StudentRequest', studentRequestSchema);
