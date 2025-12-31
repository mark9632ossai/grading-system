const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
    subjectCode: {
        type: String,
        required: true,
        unique: true
    },
    subjectName: {
        type: String,
        required: true
    },
    description: String,
    gradeLevel: {
        type: String,
        enum: ['9', '10', '11', '12'],
        required: true
    },
    credits: {
        type: Number,
        default: 1
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
});

module.exports = mongoose.model('Subject', subjectSchema);