const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const gradeRoutes = require('./routes/grades');
const studentRoutes = require('./routes/students');
const adminRoutes = require('./routes/admin');


const app = express();


// =======================
// DATABASE CONNECTION
// =======================
const mongoUrl = process.env.MONGODB_URI || 'mongodb://localhost:27017/grading-system';

mongoose.connect(mongoUrl)
.then(() => console.log('✅ MongoDB connected successfully'))
.catch(err => console.error('❌ MongoDB connection error:', err));


// =======================
// MIDDLEWARE
// =======================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));


// =======================
// VIEW ENGINE
// =======================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));


// =======================
// 🔐 SESSION CONFIG (FIXED)
// =======================
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    rolling: true, // keeps session fresh
    store: MongoStore.create({ 
        mongoUrl,
        ttl: 14 * 24 * 60 * 60, // 14 days
        autoRemove: 'native',
        touchAfter: 24 * 3600 // 🔥 prevents constant touching
    }),
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24,
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
    }
}));


// =======================
// 🌍 GLOBAL TEMPLATE VARIABLES (CRASH-PROOF)
// =======================
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.successMessage = req.session.successMessage || null;
    res.locals.errorMessage = req.session.errorMessage || null;

    // Prevent EJS crashes
    res.locals.error = null;
    res.locals.formData = {};

    // Clear flash messages
    req.session.successMessage = null;
    req.session.errorMessage = null;

    next();
});


// =======================
// ROUTES
// =======================
app.use('/auth', authRoutes);
app.use('/grades', gradeRoutes);
app.use('/students', studentRoutes);
app.use('/admin', adminRoutes);


// =======================
// HOME ROUTE
// =======================
app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/grades/dashboard');
    }
    res.render('index', { title: 'Grading System' });
});


// =======================
// 404 HANDLER
// =======================
app.use((req, res) => {
    res.status(404).render('error', {
        error: 'Page not found',
        message: 'The page you are looking for does not exist.'
    });
});


// =======================
// 🛡 SAFE GLOBAL ERROR HANDLER
// =======================
app.use((err, req, res, next) => {
    console.error('💥 ERROR:', err.stack);

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).render('error', {
        error: 'Internal Server Error',
        message: 'Something went wrong! Please try again later.'
    });
});


// =======================
// SERVER START
// =======================
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});
