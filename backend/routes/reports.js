const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// POST /api/reports - Create new report
router.post('/', authenticate, authorize('mahasiswa'), upload.array('images', 5), async (req, res) => {
    try {
        const { title, description, category, location, room, priority } = req.body;

        if (!title || !description || !category || !location || !room) {
            return res.status(400).json({ success: false, message: 'Semua field wajib diisi.' });
        }

        const report = await Report.create({
            title, description, category, location, room,
            priority: priority || 'Sedang',
            user_id: req.user.id
        });

        // Save uploaded images
        if (req.files && req.files.length > 0) {
            for (const file of req.files) {
                await Report.addImage(report.id, `/uploads/${file.filename}`, 'damage', req.user.id);
            }
        }

        await ActivityLog.create({
            user_id: req.user.id,
            report_id: report.id,
            activity: 'Laporan Dibuat',
            details: `Laporan "${title}" telah dibuat dengan tiket ${report.ticket_number}`
        });

        res.status(201).json({ success: true, message: 'Laporan berhasil dibuat!', data: report });
    } catch (error) {
        console.error('Create report error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/reports - List reports (role-filtered)
router.get('/', authenticate, async (req, res) => {
    try {
        let reports;
        const filters = {
            status: req.query.status,
            category: req.query.category,
            priority: req.query.priority,
            search: req.query.search,
            limit: req.query.limit
        };

        if (req.user.role === 'mahasiswa') {
            reports = await Report.findByUserId(req.user.id, filters);
        } else if (req.user.role === 'teknisi') {
            reports = await Report.findByTechnicianId(req.user.id, filters);
        } else {
            reports = await Report.findAll(filters);
        }

        res.json({ success: true, data: reports });
    } catch (error) {
        console.error('Get reports error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/reports/stats - Get statistics
router.get('/stats', authenticate, async (req, res) => {
    try {
        let stats;
        if (req.user.role === 'mahasiswa') {
            stats = await Report.getStatistics(req.user.id);
        } else {
            stats = await Report.getStatistics();
        }
        res.json({ success: true, data: stats });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/reports/technician-stats - Technician's own stats
router.get('/technician-stats', authenticate, authorize('teknisi'), async (req, res) => {
    try {
        const stats = await Report.getTechnicianStats(req.user.id);
        res.json({ success: true, data: stats });
    } catch (error) {
        console.error('Get technician stats error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/reports/:id - Get report detail
router.get('/:id', authenticate, async (req, res) => {
    try {
        const report = await Report.findById(req.params.id);
        if (!report) {
            return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
        }

        // Access control
        if (req.user.role === 'mahasiswa' && report.user_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Anda tidak memiliki akses.' });
        }
        if (req.user.role === 'teknisi' && report.technician_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Anda tidak memiliki akses.' });
        }

        res.json({ success: true, data: report });
    } catch (error) {
        console.error('Get report error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// PUT /api/reports/:id/status - Update status
router.put('/:id/status', authenticate, authorize('admin', 'teknisi'), async (req, res) => {
    try {
        const { status, admin_notes } = req.body;
        if (!status) {
            return res.status(400).json({ success: false, message: 'Status wajib diisi.' });
        }

        const updated = await Report.updateStatus(req.params.id, status, admin_notes);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
        }

        await ActivityLog.create({
            user_id: req.user.id,
            report_id: parseInt(req.params.id),
            activity: `Status diubah menjadi "${status}"`,
            details: admin_notes || null
        });

        res.json({ success: true, message: 'Status berhasil diperbarui.' });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// PUT /api/reports/:id/assign - Assign technician
router.put('/:id/assign', authenticate, authorize('admin'), async (req, res) => {
    try {
        const { technician_id } = req.body;
        if (!technician_id) {
            return res.status(400).json({ success: false, message: 'Teknisi wajib dipilih.' });
        }

        const assigned = await Report.assignTechnician(req.params.id, technician_id);
        if (!assigned) {
            return res.status(404).json({ success: false, message: 'Laporan tidak ditemukan.' });
        }

        await ActivityLog.create({
            user_id: req.user.id,
            report_id: parseInt(req.params.id),
            activity: 'Ditugaskan ke Teknisi',
            details: `Laporan ditugaskan ke teknisi ID: ${technician_id}`
        });

        res.json({ success: true, message: 'Teknisi berhasil ditugaskan.' });
    } catch (error) {
        console.error('Assign technician error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// POST /api/reports/:id/images - Upload repair images
router.post('/:id/images', authenticate, authorize('teknisi'), upload.array('images', 5), async (req, res) => {
    try {
        const { type } = req.body; // 'before' or 'after'
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah.' });
        }

        const imageIds = [];
        for (const file of req.files) {
            const id = await Report.addImage(req.params.id, `/uploads/${file.filename}`, type || 'after', req.user.id);
            imageIds.push(id);
        }

        await ActivityLog.create({
            user_id: req.user.id,
            report_id: parseInt(req.params.id),
            activity: `Foto ${type || 'after'} diunggah`,
            details: `${req.files.length} foto diunggah`
        });

        res.json({ success: true, message: 'Foto berhasil diunggah.', data: { imageIds } });
    } catch (error) {
        console.error('Upload images error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

module.exports = router;
