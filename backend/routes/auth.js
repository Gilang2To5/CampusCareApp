const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const { authenticate } = require('../middleware/auth');

// POST /api/auth/register
router.post('/register', async (req, res) => {
    try {
        const { fullname, nim, email, phone, password, confirmPassword } = req.body;

        // Validation
        if (!fullname || !email || !password) {
            return res.status(400).json({ success: false, message: 'Nama, email, dan password wajib diisi.' });
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, message: 'Password minimal 8 karakter.' });
        }
        if (confirmPassword && password !== confirmPassword) {
            return res.status(400).json({ success: false, message: 'Password dan konfirmasi tidak cocok.' });
        }

        // Check if email exists
        const existing = await User.findByEmail(email);
        if (existing) {
            return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
        }

        const userId = await User.create({ fullname, nim, email, phone, password, role: 'mahasiswa' });
        await ActivityLog.create({ user_id: userId, activity: 'User registered', details: `${fullname} mendaftar sebagai mahasiswa` });

        res.status(201).json({ success: true, message: 'Pendaftaran berhasil! Silakan login.', data: { id: userId } });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email dan password wajib diisi.' });
        }

        const user = await User.findByEmail(email);
        if (!user) {
            return res.status(401).json({ success: false, message: 'Email atau password salah.' });
        }

        const isValid = await User.verifyPassword(password, user.password);
        if (!isValid) {
            return res.status(401).json({ success: false, message: 'Email atau password salah.' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, fullname: user.fullname },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        await ActivityLog.create({ user_id: user.id, activity: 'User logged in' });

        res.json({
            success: true,
            message: 'Login berhasil!',
            data: {
                token,
                user: {
                    id: user.id,
                    fullname: user.fullname,
                    email: user.email,
                    role: user.role,
                    nim: user.nim
                }
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
        }
        res.json({ success: true, data: user });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

module.exports = router;
