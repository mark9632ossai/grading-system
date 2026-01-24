const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const isLoggedIn = require('../middlewares/isLoggedIn');
const isAdmin = require('../middlewares/isAdmin');
const isTeacher = require('../middlewares/isTeacher');

// ===========================
// List students (Admin & Teacher only)
// ===========================
router.get('/list', isLoggedIn, (req, res, next) => {
    if (req.session.user.role === 'admin' || req.session.user.role === 'teacher') {
        return next();
    }
    return res.redirect('/grades/dashboard');
}, studentController.listStudents);

// ===========================
// Teacher submits request
// ===========================
router.post('/request', isLoggedIn, isTeacher, studentController.requestStudent);

// ===========================
// Admin views requests
// ===========================
router.get('/requests', isLoggedIn, isAdmin, studentController.getRequests);

// ===========================
// Admin approves
// ===========================
router.post('/approve/:id', isLoggedIn, isAdmin, studentController.approveRequest);

module.exports = router;
