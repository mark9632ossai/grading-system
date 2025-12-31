const Grade = require('../models/Grade');
const Student = require('../models/Student');
const Subject = require('../models/Subject');
const User = require('../models/User');

exports.dashboard = async (req, res) => {
    try {
        const user = req.session.user;
        let data = {};

        if (user.role === 'student') {
            // Find user with studentId populated
            const studentUser = await User.findById(user.id).populate('studentId');
            
            // Check if student exists
            if (!studentUser || !studentUser.studentId) {
                req.session.errorMessage = 'Student profile not found. Please contact administrator.';
                return res.redirect('/auth/logout');
            }
            
            const grades = await Grade.find({ student: studentUser.studentId._id })
                .populate('subject')
                .sort({ academicYear: -1, term: 1 });
            
            data = {
                student: studentUser.studentId,
                grades,
                role: 'student'
            };
        } else if (user.role === 'teacher') {
            const subjects = await Subject.find({ teacher: user.id });
            const grades = await Grade.find({ teacher: user.id })
                .populate('student')
                .populate('subject');
            
            data = {
                subjects,
                grades,
                role: 'teacher'
            };
        } else if (user.role === 'admin') {
            const students = await Student.countDocuments();
            const subjects = await Subject.countDocuments();
            const grades = await Grade.countDocuments();
            
            data = {
                stats: { students, subjects, grades },
                role: 'admin'
            };
        }

        res.render('grades/dashboard', data);
    } catch (error) {
        console.error('Dashboard error:', error);
        res.render('error', { 
            error: 'Dashboard Error',
            message: error.message 
        });
    }
};

exports.viewGrades = async (req, res) => {
    try {
        const user = req.session.user;
        
        if (user.role !== 'student') {
            return res.redirect('/grades/dashboard');
        }

        // Find user with studentId populated
        const studentUser = await User.findById(user.id).populate('studentId');
        
        // Check if student exists
        if (!studentUser || !studentUser.studentId) {
            req.session.errorMessage = 'Student profile not found. Please contact administrator.';
            return res.redirect('/auth/logout');
        }
        
        const grades = await Grade.find({ student: studentUser.studentId._id })
            .populate('subject')
            .sort({ academicYear: -1, term: 1 });

        // Calculate overall GPA
        const totalGPA = grades.reduce((sum, grade) => sum + (grade.gpa || 0), 0);
        const overallGPA = grades.length > 0 ? (totalGPA / grades.length).toFixed(2) : 0;

        res.render('grades/view-grades', {
            grades,
            student: studentUser.studentId,
            overallGPA
        });
    } catch (error) {
        console.error('View grades error:', error);
        res.render('error', { 
            error: 'View Grades Error',
            message: error.message 
        });
    }
};

// GET: Render add grade form
exports.showAddGradeForm = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        const subjects = await Subject.find({ teacher: req.session.user.id });
        const students = await Student.find();
        
        res.render('grades/add-grade', { 
            subjects, 
            students,
            formData: {} // Empty form data for GET request
        });
    } catch (error) {
        console.error('Show add grade form error:', error);
        res.render('error', { 
            error: 'Add Grade Form Error',
            message: error.message 
        });
    }
};

// POST: Handle grade submission with validation
exports.addGrade = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        // Validate input
        const errors = [];
        
        // Validate student exists
        const student = await Student.findById(req.body.studentId);
        if (!student) {
            errors.push('Student not found');
        }
        
        // Validate subject exists
        const subject = await Subject.findById(req.body.subjectId);
        if (!subject) {
            errors.push('Subject not found');
        }
        
        // Validate required fields
        if (!req.body.academicYear) {
            errors.push('Academic year is required');
        }
        
        if (!req.body.term) {
            errors.push('Term is required');
        }
        
        // Validate scores are numbers
        const midterm = parseFloat(req.body.midterm);
        const final = parseFloat(req.body.final);
        
        if (isNaN(midterm) || midterm < 0 || midterm > 100) {
            errors.push('Midterm score must be a number between 0 and 100');
        }
        
        if (isNaN(final) || final < 0 || final > 100) {
            errors.push('Final score must be a number between 0 and 100');
        }
        
        // Validate array inputs
        let quizzes = [];
        let assignments = [];
        let projects = [];
        
        if (req.body.quizzes) {
            quizzes = req.body.quizzes.split(',').map(Number);
            if (quizzes.some(isNaN)) {
                errors.push('Quiz scores must be numbers');
            }
        }
        
        if (req.body.assignments) {
            assignments = req.body.assignments.split(',').map(Number);
            if (assignments.some(isNaN)) {
                errors.push('Assignment scores must be numbers');
            }
        }
        
        if (req.body.projects) {
            projects = req.body.projects.split(',').map(Number);
            if (projects.some(isNaN)) {
                errors.push('Project scores must be numbers');
            }
        }

        // If there are errors, re-render the form with error messages
        if (errors.length > 0) {
            const subjects = await Subject.find({ teacher: req.session.user.id });
            const students = await Student.find();
            
            return res.render('grades/add-grade', {
                error: errors.join(', '),
                subjects,
                students,
                formData: req.body // Preserve form data
            });
        }

        // Create grade object
        const gradeData = {
            student: req.body.studentId,
            subject: req.body.subjectId,
            academicYear: req.body.academicYear,
            term: req.body.term,
            scores: {
                quizzes: quizzes.filter(score => !isNaN(score)),
                assignments: assignments.filter(score => !isNaN(score)),
                projects: projects.filter(score => !isNaN(score)),
                midterm: midterm,
                final: final
            },
            teacher: req.session.user.id
        };

        const grade = new Grade(gradeData);
        await grade.save();

        // Redirect with success message
        req.session.successMessage = 'Grade added successfully!';
        res.redirect('/grades/dashboard');
    } catch (error) {
        console.error('Add grade error:', error);
        
        // Handle duplicate grade entry
        if (error.code === 11000 || error.message.includes('duplicate')) {
            const subjects = await Subject.find({ teacher: req.session.user.id });
            const students = await Student.find();
            
            return res.render('grades/add-grade', {
                error: 'A grade already exists for this student, subject, term, and academic year.',
                subjects,
                students,
                formData: req.body
            });
        }
        
        // Handle validation errors
        if (error.name === 'ValidationError') {
            const subjects = await Subject.find({ teacher: req.session.user.id });
            const students = await Student.find();
            
            const validationErrors = Object.values(error.errors).map(err => err.message);
            return res.render('grades/add-grade', {
                error: validationErrors.join(', '),
                subjects,
                students,
                formData: req.body
            });
        }
        
        // General error
        const subjects = await Subject.find({ teacher: req.session.user.id });
        const students = await Student.find();
        
        res.render('grades/add-grade', {
            error: error.message,
            subjects,
            students,
            formData: req.body
        });
    }
};

// Edit grade - GET
exports.editGradeForm = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        const gradeId = req.params.id;
        
        const grade = await Grade.findById(gradeId)
            .populate('student')
            .populate('subject');
        
        if (!grade) {
            req.session.errorMessage = 'Grade not found';
            return res.redirect('/grades/dashboard');
        }

        // Check if teacher owns this grade
        if (grade.teacher.toString() !== req.session.user.id) {
            req.session.errorMessage = 'You are not authorized to edit this grade';
            return res.redirect('/grades/dashboard');
        }

        const subjects = await Subject.find({ teacher: req.session.user.id });
        const students = await Student.find();
        
        res.render('grades/edit-grade', {
            grade,
            subjects,
            students,
            formData: {
                studentId: grade.student._id,
                subjectId: grade.subject._id,
                academicYear: grade.academicYear,
                term: grade.term,
                quizzes: grade.scores.quizzes.join(', '),
                assignments: grade.scores.assignments.join(', '),
                projects: grade.scores.projects.join(', '),
                midterm: grade.scores.midterm,
                final: grade.scores.final
            }
        });
    } catch (error) {
        console.error('Edit grade form error:', error);
        req.session.errorMessage = 'Error loading grade for editing';
        res.redirect('/grades/dashboard');
    }
};

// Edit grade - POST
exports.editGrade = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        const gradeId = req.params.id;
        
        // Validate input
        const errors = [];
        
        // Validate student exists
        const student = await Student.findById(req.body.studentId);
        if (!student) {
            errors.push('Student not found');
        }
        
        // Validate subject exists
        const subject = await Subject.findById(req.body.subjectId);
        if (!subject) {
            errors.push('Subject not found');
        }
        
        // Validate scores are numbers
        const midterm = parseFloat(req.body.midterm);
        const final = parseFloat(req.body.final);
        
        if (isNaN(midterm) || midterm < 0 || midterm > 100) {
            errors.push('Midterm score must be a number between 0 and 100');
        }
        
        if (isNaN(final) || final < 0 || final > 100) {
            errors.push('Final score must be a number between 0 and 100');
        }

        if (errors.length > 0) {
            const subjects = await Subject.find({ teacher: req.session.user.id });
            const students = await Student.find();
            
            return res.render('grades/edit-grade', {
                error: errors.join(', '),
                subjects,
                students,
                formData: req.body
            });
        }

        // Parse array inputs
        const quizzes = req.body.quizzes ? req.body.quizzes.split(',').map(Number).filter(n => !isNaN(n)) : [];
        const assignments = req.body.assignments ? req.body.assignments.split(',').map(Number).filter(n => !isNaN(n)) : [];
        const projects = req.body.projects ? req.body.projects.split(',').map(Number).filter(n => !isNaN(n)) : [];

        // Update grade
        const updatedData = {
            student: req.body.studentId,
            subject: req.body.subjectId,
            academicYear: req.body.academicYear,
            term: req.body.term,
            scores: {
                quizzes,
                assignments,
                projects,
                midterm,
                final
            }
        };

        await Grade.findByIdAndUpdate(gradeId, updatedData, { new: true, runValidators: true });
        
        req.session.successMessage = 'Grade updated successfully!';
        res.redirect('/grades/dashboard');
    } catch (error) {
        console.error('Edit grade error:', error);
        
        if (error.name === 'ValidationError') {
            const subjects = await Subject.find({ teacher: req.session.user.id });
            const students = await Student.find();
            
            const validationErrors = Object.values(error.errors).map(err => err.message);
            return res.render('grades/edit-grade', {
                error: validationErrors.join(', '),
                subjects,
                students,
                formData: req.body
            });
        }
        
        req.session.errorMessage = 'Error updating grade';
        res.redirect('/grades/dashboard');
    }
};

exports.deleteGrade = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        const gradeId = req.params.id;
        
        // Check if grade exists and teacher owns it
        const grade = await Grade.findById(gradeId);
        if (!grade) {
            req.session.errorMessage = 'Grade not found';
            return res.redirect('/grades/dashboard');
        }
        
        if (grade.teacher.toString() !== req.session.user.id) {
            req.session.errorMessage = 'You are not authorized to delete this grade';
            return res.redirect('/grades/dashboard');
        }

        await Grade.findByIdAndDelete(gradeId);
        
        req.session.successMessage = 'Grade deleted successfully!';
        res.redirect('/grades/dashboard');
    } catch (error) {
        console.error('Delete grade error:', error);
        req.session.errorMessage = 'Error deleting grade';
        res.redirect('/grades/dashboard');
    }
};

// View all grades (for teachers)
exports.viewAllGrades = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        const teacherId = req.session.user.id;
        
        // Build filter query
        let filter = { teacher: teacherId };
        
        if (req.query.academicYear) {
            filter.academicYear = req.query.academicYear;
        }
        
        if (req.query.term) {
            filter.term = req.query.term;
        }
        
        if (req.query.studentId) {
            filter.student = req.query.studentId;
        }
        
        if (req.query.subjectId) {
            filter.subject = req.query.subjectId;
        }
        
        // Get all grades assigned by this teacher
        const grades = await Grade.find(filter)
            .populate('student')
            .populate('subject')
            .sort({ academicYear: -1, term: 1, 'student.lastName': 1 });

        // Get unique students and subjects for filtering
        const studentIds = [...new Set(grades.map(g => g.student?._id?.toString()).filter(Boolean))];
        const subjectIds = [...new Set(grades.map(g => g.subject?._id?.toString()).filter(Boolean))];
        
        const students = await Student.find({ _id: { $in: studentIds } });
        const subjects = await Subject.find({ _id: { $in: subjectIds } });

        // Get unique academic years and terms
        const academicYears = [...new Set(grades.map(g => g.academicYear).filter(Boolean))];
        const terms = [...new Set(grades.map(g => g.term).filter(Boolean))];

        res.render('grades/all-grades', {
            grades,
            students,
            subjects,
            academicYears,
            terms,
            filters: {
                academicYear: req.query.academicYear || '',
                term: req.query.term || '',
                studentId: req.query.studentId || '',
                subjectId: req.query.subjectId || ''
            }
        });
    } catch (error) {
        console.error('View all grades error:', error);
        res.render('error', { 
            error: 'View All Grades Error',
            message: error.message 
        });
    }
};

// Student search for teachers
exports.searchStudents = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.json([]);
        }

        const searchTerm = req.query.q;
        
        if (!searchTerm || searchTerm.trim().length < 2) {
            return res.json([]);
        }

        const students = await Student.find({
            $or: [
                { firstName: { $regex: searchTerm, $options: 'i' } },
                { lastName: { $regex: searchTerm, $options: 'i' } },
                { studentId: { $regex: searchTerm, $options: 'i' } }
            ]
        })
        .select('studentId firstName lastName gradeLevel section')
        .limit(10);

        res.json(students);
    } catch (error) {
        console.error('Search students error:', error);
        res.json([]);
    }
};

// Get student grades summary
exports.getStudentGradesSummary = async (req, res) => {
    try {
        const studentId = req.params.studentId;
        
        const grades = await Grade.find({ student: studentId })
            .populate('subject')
            .sort({ academicYear: -1, term: 1 });

        if (grades.length === 0) {
            return res.json({ 
                success: true, 
                message: 'No grades found for this student',
                data: []
            });
        }

        // Calculate summary statistics
        const totalGPA = grades.reduce((sum, grade) => sum + (grade.gpa || 0), 0);
        const averageGPA = grades.length > 0 ? (totalGPA / grades.length).toFixed(2) : 0;
        
        const passedCount = grades.filter(g => g.remarks === 'Passed').length;
        const failedCount = grades.filter(g => g.remarks === 'Failed').length;
        
        const summary = {
            totalGrades: grades.length,
            averageGPA: parseFloat(averageGPA),
            passedCount,
            failedCount,
            passRate: grades.length > 0 ? ((passedCount / grades.length) * 100).toFixed(1) + '%' : '0%',
            grades: grades.map(grade => ({
                subject: grade.subject?.subjectName || 'Unknown',
                term: grade.term,
                score: grade.totalScore?.toFixed(2) || 'N/A',
                grade: grade.letterGrade || 'N/A',
                gpa: grade.gpa || 0,
                remarks: grade.remarks || 'N/A'
            }))
        };

        res.json({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error('Get student grades summary error:', error);
        res.json({
            success: false,
            message: error.message
        });
    }
};

// Export grades to CSV
exports.exportGrades = async (req, res) => {
    try {
        if (req.session.user.role !== 'teacher') {
            return res.redirect('/grades/dashboard');
        }

        const teacherId = req.session.user.id;
        const grades = await Grade.find({ teacher: teacherId })
            .populate('student')
            .populate('subject')
            .sort({ 'student.lastName': 1, academicYear: -1, term: 1 });

        // Convert to CSV format
        const csvHeader = 'Student ID,Student Name,Subject,Academic Year,Term,Midterm,Final,Total Score,Letter Grade,GPA,Remarks,Date\n';
        
        const csvRows = grades.map(grade => {
            const studentName = grade.student ? `${grade.student.firstName} ${grade.student.lastName}` : 'Unknown';
            const studentId = grade.student?.studentId || 'N/A';
            const subjectName = grade.subject?.subjectName || 'Unknown';
            
            return [
                `"${studentId}"`,
                `"${studentName}"`,
                `"${subjectName}"`,
                `"${grade.academicYear}"`,
                `"${grade.term}"`,
                grade.scores.midterm || '0',
                grade.scores.final || '0',
                grade.totalScore?.toFixed(2) || '0',
                `"${grade.letterGrade || 'N/A'}"`,
                grade.gpa || '0',
                `"${grade.remarks || 'N/A'}"`,
                `"${new Date(grade.submittedDate).toLocaleDateString()}"`
            ].join(',');
        }).join('\n');

        const csvContent = csvHeader + csvRows;

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=grades_export.csv');
        res.send(csvContent);
    } catch (error) {
        console.error('Export grades error:', error);
        req.session.errorMessage = 'Error exporting grades';
        res.redirect('/grades/all');
    }
};