const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const User = require('../models/User'); 
const bcrypt = require('bcryptjs'); 
const nodemailer = require('nodemailer'); // 🟢 Added

// --- 1. Nodemailer Transporter Setup ---
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS // 16-character App Password
    },
    tls: {
        rejectUnauthorized: false
    }
});

// --- 2. Safe Email Helper ---
const sendEmailSafe = (options) => {
    transporter.sendMail(options, (error, info) => {
        if (error) {
            console.error("📧 Email Notification Failed:", error.message);
        } else {
            console.log("✅ Email Notification Sent:", info.response);
        }
    });
};

// --- Helper Function for Admin Check ---
const isAdmin = (req) => {
    return req.user && req.user.role === 'admin';
};

// @route   GET api/users
router.get('/', auth, async (req, res) => {
    try {
        const users = await User.find().select('-password'); 
        res.json(users);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   POST api/users/register
router.post('/register', auth, async (req, res) => {
    try {
        const { name, staffId, email, password, mobileNumber } = req.body;
        
        // 🟢 Improved Check: Check for duplicate StaffId, Email, OR Mobile
        const existingUser = await User.findOne({ 
            $or: [{ staffId }, { email }, { mobileNumber }] 
        });

        if (existingUser) {
            let field = "User ID or Email";
            if (existingUser.mobileNumber === mobileNumber) field = "Mobile Number";
            return res.status(400).json({ msg: `${field} already exists` });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({ name, staffId, email, password: hashedPassword, mobileNumber, role: 'staff' });
        await newUser.save();
        
        // 🟢 Send Welcome Email
        sendEmailSafe({
            from: `"Office Admin" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: 'Welcome! Your Account Credentials',
            html: `<h3>Welcome ${name},</h3>
                   <p>Your account is ready. Login using:</p>
                   <p><b>Staff ID:</b> ${staffId}<br><b>Password:</b> ${password}</p>`
        });

        res.status(201).json({ msg: 'Staff registered successfully.' });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   PUT api/users/:id
router.put('/:id', auth, async (req, res) => {
    const userId = req.params.id;
    const updateFields = req.body;

    try {
        // 1. Fetch the user BEFORE updating to see old values
        let user = await User.findById(userId);
        if (!user) return res.status(404).json({ msg: 'User not found' });

        // 2. Track what is actually being changed
        let changes = [];
        const fieldsToTrack = ['name', 'email', 'mobileNumber', 'staffId', 'role'];
        
        fieldsToTrack.forEach(field => {
            if (updateFields[field] && updateFields[field] !== user[field]) {
                changes.push(`<li><strong>${field}:</strong> Changed from "<i>${user[field]}</i>" to "<b>${updateFields[field]}</b>"</li>`);
            }
        });

        if (updateFields.password) {
            const salt = await bcrypt.genSalt(10);
            updateFields.password = await bcrypt.hash(updateFields.password, salt);
            changes.push(`<li><strong>Password:</strong> Your password was successfully updated.</li>`);
        }

        // 3. Perform the update
        user = await User.findByIdAndUpdate(
            userId, 
            { $set: updateFields }, 
            { new: true, runValidators: true }
        ).select('-password');

        // 4. Only send email if something actually changed
        if (changes.length > 0) {
            sendEmailSafe({
                from: `"Office Security" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: 'Security Alert: Your Profile was Updated',
                html: `
                    <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
                        <h2 style="color: #2c3e50;">Account Update Summary</h2>
                        <p>Hello ${user.name},</p>
                        <p>The following changes were made to your account on <b>${new Date().toLocaleString()}</b>:</p>
                        <ul style="background: #fdfdfd; padding: 15px; border: 1px solid #f1f1f1; list-style-type: none;">
                            ${changes.join('')}
                        </ul>
                        <p style="color: #666; font-size: 0.9em;">If you did not authorize these changes, please contact IT support immediately.</p>
                    </div>`
            });
        }

        res.json(user);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// @route   DELETE api/users/:id
router.delete('/:id', auth, async (req, res) => {
    if (!isAdmin(req)) {
        return res.status(403).json({ msg: 'Authorization denied. Admin access required.' });
    }

    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ msg: 'User not found' });
        if (req.user.id === req.params.id) return res.status(400).json({ msg: 'Cannot delete yourself.' });
        
        await User.findByIdAndDelete(req.params.id);

        // 🟢 Send Deletion Notice
        sendEmailSafe({
            from: `"Office Admin" <${process.env.EMAIL_USER}>`,
            to: user.email,
            subject: 'Account Deactivated',
            html: `<p>Hello ${user.name}, your account has been removed by the administrator.</p>`
        });

        res.json({ msg: 'User deleted successfully' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;