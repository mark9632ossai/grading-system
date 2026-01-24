const User = require('../models/User');

exports.createStaff = async (req, res) => {
    try {
        const { username, email, password, role } = req.body;

        if (!['teacher','admin'].includes(role)) {
            return res.send('Invalid role');
        }

        const existing = await User.findOne({ $or: [{ username }, { email }] });
        if (existing) return res.send('User already exists');

        const user = new User({ username, email, password, role });
        await user.save();

        req.session.successMessage = `${role} account created!`;
        res.redirect('/admin/dashboard');
    } catch (err) {
        res.send(err.message);
    }
};
