// test.js - Test if basic routes work
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const path = require('path');
require('dotenv').config();

const app = express();

// Database connection
mongoose.connect(process.env.MONGODB_URI)
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB error:', err));

// Middleware

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Simple session
app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: true,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Test routes
app.get('/', (req, res) => {
    res.render('index', { title: 'Test Page' });
});

app.get('/test-login', (req, res) => {
    res.render('auth/login', { 
        error: null,
        formData: {}
    });
});

app.get('/test-register', (req, res) => {
    res.render('auth/register', { 
        error: null,
        formData: {}
    });
    
});

const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
    console.log(`✅ Test server: http://localhost:${PORT}`);
    console.log(`✅ Test login: http://localhost:${PORT}/test-login`);
    console.log(`✅ Test register: http://localhost:${PORT}/test-register`);
});

app.li