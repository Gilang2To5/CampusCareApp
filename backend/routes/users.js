const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/users - List all users (Admin only)
router.get('/', authenticate, authorize('admin'), async (req, res) => {
    try {
        const filters = {
            role: req.query.role,
            is_active: req.query.is_active !== undefined ? parseInt(req.query.is_active) : undefined,
            search: req.query.search
        };
        const users = await User.findAll(filters);
        res.json({ success: true, data: users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// POST /api/users - Create user (Admin only)
router.post('/', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { fullname, nim, email, phone, password, role, division } = req.body;
        if (!fullname || !email || !password || !role) {
            return res.status(400).json({ success: false, message: 'Data tidak lengkap.' });
        }

        const existing = await User.findByEmail(email);
        if (existing) {
            return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
        }

        const userId = await User.create({ fullname, nim, email, phone, password, role });
        if (division) {
            await User.update(userId, { division });
        }

        res.status(201).json({ success: true, message: 'User berhasil dibuat.', data: { id: userId } });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// PUT /api/users/:id - Update user (Admin only)
router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const updated = await User.update(req.params.id, req.body);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
        }
        res.json({ success: true, message: 'User berhasil diperbarui.' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// DELETE /api/users/:id - Deactivate user (Admin only)
router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
    try {
        const deactivated = await User.deactivate(req.params.id);
        if (!deactivated) {
            return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
        }
        res.json({ success: true, message: 'User berhasil dinonaktifkan.' });
    } catch (error) {
        console.error('Deactivate user error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/users/technicians - Get active technicians
router.get('/technicians', authenticate, authorize('admin'), async (req, res) => {
    try {
        const technicians = await User.getActiveTechnicians();
        res.json({ success: true, data: technicians });
    } catch (error) {
        console.error('Get technicians error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

module.exports = router;
