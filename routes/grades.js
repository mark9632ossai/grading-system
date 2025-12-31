const express = require('express');
const router = express.Router();
const gradesController = require('../controllers/gradesController');

// Middleware to check authentication
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/auth/login');
    }
    next();
};

// Middleware to check if user is teacher
const requireTeacher = (req, res, next) => {
    if (req.session.user.role !== 'teacher') {
        return res.redirect('/grades/dashboard');
    }
    next();
};

// Dashboard
router.get('/dashboard', requireAuth, gradesController.dashboard);

// View grades (student only)
router.get('/view', requireAuth, gradesController.viewGrades);

// Add grade (teacher only) - GET: Show form
router.get('/add', requireAuth, requireTeacher, gradesController.showAddGradeForm);

// Add grade (teacher only) - POST: Handle form submission
router.post('/add', requireAuth, requireTeacher, gradesController.addGrade);

// Edit grade (teacher only)
router.get('/edit/:id', requireAuth, requireTeacher, gradesController.editGrade);
router.post('/edit/:id', requireAuth, requireTeacher, gradesController.editGrade);

// Delete grade (teacher only)
router.get('/delete/:id', requireAuth, requireTeacher, gradesController.deleteGrade);

// View all grades (teacher only)
router.get('/all', requireAuth, requireTeacher, gradesController.viewAllGrades);

// Student search API (teacher only)
router.get('/search-students', requireAuth, requireTeacher, gradesController.searchStudents);

module.exports = router;