const User = require('../models/User');
const Student = require('../models/Student');

// =======================
// REGISTER (Teachers/Admins only)
// =======================
exports.register = async (req, res) => {
    try {
        const { username, email, password, role, studentId } = req.body;

        if (role === 'student') {
            return res.render('auth/register', {
                error: 'Students cannot self-register.',
                formData: req.body
            });
        }

        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.render('auth/register', {
                error: 'User already exists',
                formData: req.body
            });
        }

        const user = new User({
            username,
            email,
            password,
            role
        });

        await user.save();

        req.session.successMessage = 'Registration successful!';
        res.redirect('/auth/login');

    } catch (error) {
        res.render('auth/register', {
            error: 'Registration failed: ' + error.message,
            formData: req.body
        });
    }
};

// =======================
// LOGIN
// =======================
exports.login = async (req, res) => {
    try {
        const { role } = req.body;

        // ---------- STUDENT LOGIN ----------
        if (role === 'student') {
            const { studentId } = req.body;

            const student = await Student.findOne({ studentId });
            if (!student) {
                return res.render('auth/login', {
                    error: 'Invalid Student ID',
                    formData: req.body
                });
            }

            const user = await User.findOne({ studentId: student._id });
            if (!user) {
                return res.render('auth/login', {
                    error: 'No account linked to this Student ID',
                    formData: req.body
                });
            }

            req.session.user = {
                id: user._id,
                username: user.username,
                role: user.role,
                studentId: student.studentId
            };

            req.session.successMessage = 'Login successful!';
            return res.redirect('/grades/dashboard');
        }

        // ---------- TEACHER / ADMIN LOGIN ----------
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

// =======================
// LOGOUT
// =======================
exports.logout = (req, res) => {
    req.session.destroy();
    res.redirect('/');
};
