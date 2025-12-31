const mongoose = require('mongoose');

const gradeSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },
    subject: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
        required: true
    },
    academicYear: {
        type: String,
        required: true
    },
    term: {
        type: String,
        enum: ['First', 'Second', 'Third', 'Final'],
        required: true
    },
    scores: {
        quizzes: [Number],
        assignments: [Number],
        projects: [Number],
        midterm: Number,
        final: Number
    },
    totalScore: Number,
    letterGrade: {
        type: String,
        enum: ['A', 'B', 'C', 'D', 'F', 'I']
    },
    gpa: Number,
    remarks: String,
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    submittedDate: {
        type: Date,
        default: Date.now
    }
});

// Calculate total score and grade before saving
gradeSchema.pre('save', function(next) {
    const quizAvg = this.scores.quizzes.length > 0 ? 
        this.scores.quizzes.reduce((a, b) => a + b) / this.scores.quizzes.length : 0;
    const assignAvg = this.scores.assignments.length > 0 ? 
        this.scores.assignments.reduce((a, b) => a + b) / this.scores.assignments.length : 0;
    
    this.totalScore = (quizAvg * 0.2) + 
                     (assignAvg * 0.2) + 
                     (this.scores.projects.reduce((a, b) => a + b, 0) / this.scores.projects.length || 0 * 0.2) +
                     (this.scores.midterm * 0.2) + 
                     (this.scores.final * 0.2);

    // Determine letter grade
    if (this.totalScore >= 90) this.letterGrade = 'A';
    else if (this.totalScore >= 80) this.letterGrade = 'B';
    else if (this.totalScore >= 70) this.letterGrade = 'C';
    else if (this.totalScore >= 60) this.letterGrade = 'D';
    else this.letterGrade = 'F';

    // Calculate GPA
    switch(this.letterGrade) {
        case 'A': this.gpa = 4.0; break;
        case 'B': this.gpa = 3.0; break;
        case 'C': this.gpa = 2.0; break;
        case 'D': this.gpa = 1.0; break;
        default: this.gpa = 0.0;
    }

    // Add remarks
    this.remarks = this.totalScore >= 60 ? 'Passed' : 'Failed';
    
    next();
});

module.exports = mongoose.model('Grade', gradeSchema);