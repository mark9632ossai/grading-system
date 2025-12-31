const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const path = require('path');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const gradeRoutes = require('./routes/grades');

const app = express();

// Database connection
const mongoUrl = process.env.MONGODB_URI || 'mongodb://localhost:27017/grading-system';

mongoose.connect(mongoUrl)
.then(() => {
    console.log('✅ MongoDB connected successfully');
})
.catch(err => {
    console.error('❌ MongoDB connection error:', err);
});

// Middleware - Express 5.x doesn't need body-parser, it's built-in
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session configuration - connect-mongo v6.x syntax
// NOTE: connect-mongo v6.x requires different configuration
app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: mongoUrl,
        // For v6.x, you might need to pass the clientPromise
        // clientPromise: mongoose.connection.getClient() // Uncomment if needed
    }),
    cookie: { 
        maxAge: 1000 * 60 * 60 * 24, // 24 hours
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production'
    }
}));

// Flash messages and user data middleware
app.use((req, res, next) => {
    // Set user data
    res.locals.user = req.session.user || null;
    
    // Set flash messages
    res.locals.successMessage = req.session.successMessage || null;
    res.locals.errorMessage = req.session.errorMessage || null;
    res.locals.infoMessage = req.session.infoMessage || null;
    res.locals.warningMessage = req.session.warningMessage || null;
    
    // Clear flash messages after they're used
    delete req.session.successMessage;
    delete req.session.errorMessage;
    delete req.session.infoMessage;
    delete req.session.warningMessage;
    
    // Add helper function to set flash messages
    req.setFlash = function(type, message) {
        req.session[`${type}Message`] = message;
    };
    
    next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/grades', gradeRoutes);

// Home route
app.get('/', (req, res) => {
    if (req.session.user) {
        return res.redirect('/grades/dashboard');
    }
    res.render('index', { title: 'Grading System' });
});

// 404 Error handler
app.use((req, res, next) => {
    res.status(404).render('error', {
        error: 'Page not found',
        message: 'The page you are looking for does not exist.'
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).render('error', {
        error: 'Internal Server Error',
        message: 'Something went wrong! Please try again later.'
    });
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});