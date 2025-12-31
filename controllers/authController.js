const User = require('../models/User');
const Student = require('../models/Student');

exports.register = async (req, res) => {
    try {
        const { username, email, password, role, studentId } = req.body;
        
        // Check if user exists
        const existingUser = await User.findOne({ $or: [{email}, {username}] });
        if (existingUser) {
            return res.render('auth/register', { 
                error: 'User already exists',
                formData: req.body
            });
        }

        let student = null;
        if (role === 'student' && studentId) {
            student = await Student.findOne({ studentId });
            if (!student) {
                return res.render('auth/register', {
                    error: 'Student ID not found',
                    formData: req.body
                });
            }
        }

        const user = new User({
            username,
            email,
            password,
            role,
            studentId: student ? student._id : null
        });

        await user.save();

        req.session.user = {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        };

        req.session.successMessage = 'Registration successful!';
        res.redirect('/grades/dashboard');
    } catch (error) {
        res.render('auth/register', {
            error: 'Registration failed: ' + error.message,
            formData: req.body
        });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const user = await User.findOne({ email });
        if (!user) {
            return res.render('auth/login', {
                error: 'Invalid credentials',
                formData: req.body
            });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.render('auth/login', {
                error: 'Invalid credentials',
                formData: req.body
            });
        }

        req.session.user = {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        };

        req.session.successMessage = 'Login successful!';
        res.redirect('/grades/dashboard');
    } catch (error) {
        res.render('auth/login', {
            error: 'Login failed: ' + error.message,
            formData: req.body
        });
    }
};

exports.logout = (req, res) => {
    req.session.destroy();
    res.redirect('/');
};