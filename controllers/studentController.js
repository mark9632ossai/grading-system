const Student = require('../models/Student');
const StudentRequest = require('../models/StudentRequest');
const User = require('../models/User');
const generateStudentId = require('../utils/generateStudentId');

// ===========================
// List all students (Teacher/Admin)
// ===========================
exports.listStudents = async (req, res) => {
    try {
        const students = await Student.find().sort({ createdAt: -1 });
        res.render('students/list', { students });
    } catch (err) {
        res.send(err.message);
    }
};

// ===========================
// Teacher submits request
// ===========================
exports.requestStudent = async (req, res) => {
    try {
        const request = new StudentRequest({
            ...req.body,
            requestedBy: req.session.user.id
        });

        await request.save();
        req.session.successMessage = "Student request submitted!";
        res.redirect('/students/requests');

    } catch (err) {
        res.send(err.message);
    }
};

// ===========================
// Admin views pending requests
// ===========================
exports.getRequests = async (req, res) => {
    const requests = await StudentRequest
        .find({ status: 'pending' })
        .populate('requestedBy');

    res.render('students/requests', { requests });
};

// ===========================
// Admin approves request
// ===========================
exports.approveRequest = async (req, res) => {
    try {
        const request = await StudentRequest.findById(req.params.id);

        if (!request) return res.send("Request not found");

        const studentId = await generateStudentId(
            request.gradeLevel,
            request.academicYear
        );

        const student = new Student({
            studentId,
            firstName: request.firstName,
            lastName: request.lastName,
            dateOfBirth: request.dateOfBirth,
            gender: request.gender,
            gradeLevel: request.gradeLevel,
            section: request.section,
            academicYear: request.academicYear,
            contactNumber: request.contactNumber,
            parentName: request.parentName,
            parentContact: request.parentContact,
            address: request.address
        });

        await student.save();

        const user = new User({
            username: studentId,
            role: 'student',
            studentId: student._id
        });

        await user.save();

        request.status = 'approved';
        await request.save();

        req.session.successMessage = "Student approved and created!";
        res.redirect('/students/requests');

    } catch (err) {
        res.send(err.message);
    }
};
