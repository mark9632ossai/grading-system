const Student = require('../models/Student');

async function generateStudentId(gradeLevel, academicYear) {
    const prefix = `STD-${gradeLevel}-${academicYear}`;

    const lastStudent = await Student.findOne({
        studentId: { $regex: `^${prefix}` }
    }).sort({ studentId: -1 });

    let nextNumber = 1;

    if (lastStudent) {
        const parts = lastStudent.studentId.split('-');
        nextNumber = parseInt(parts[3]) + 1;
    }

    const paddedNumber = String(nextNumber).padStart(3, '0');

    return `${prefix}-${paddedNumber}`;
}

module.exports = generateStudentId;
