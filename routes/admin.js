const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const isLoggedIn = require('../middlewares/isLoggedIn');
const isAdmin = require('../middlewares/isAdmin');

// Admin dashboard
router.get('/dashboard', isLoggedIn, isAdmin, (req, res) => {
    res.render('admin/dashboard');
});

// Create teacher/admin
router.post('/create-staff', isLoggedIn, isAdmin, adminController.createStaff);

module.exports = router;
