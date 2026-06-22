const express = require('express');
const router = express.Router();
const Report = require('../models/Report');
const User = require('../models/User');
const { authenticate, authorize } = require('../middleware/auth');

// GET /api/analytics/overview - Global statistics
router.get('/overview', async (req, res) => {
    try {
        const stats = await Report.getStatistics();
        const userCounts = await User.countByRole();
        const techCount = userCounts.find(r => r.role === 'teknisi');

        // Calculate completed count
        const completed = stats.byStatus.find(s => s.status === 'Selesai');
        const active = stats.byStatus.filter(s => !['Selesai', 'Ditolak'].includes(s.status))
                            .reduce((sum, s) => sum + s.count, 0);

        res.json({
            success: true,
            data: {
                totalReports: stats.total,
                completedReports: completed ? completed.count : 0,
                activeReports: active,
                activeTechnicians: techCount ? techCount.count : 0,
                byStatus: stats.byStatus
            }
        });
    } catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/analytics/by-category
router.get('/by-category', authenticate, authorize('admin'), async (req, res) => {
    try {
        const data = await Report.getByCategory();
        res.json({ success: true, data });
    } catch (error) {
        console.error('Analytics by category error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/analytics/by-month
router.get('/by-month', authenticate, authorize('admin'), async (req, res) => {
    try {
        const year = req.query.year || new Date().getFullYear();
        const data = await Report.getByMonth(parseInt(year));
        res.json({ success: true, data });
    } catch (error) {
        console.error('Analytics by month error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/analytics/top-locations
router.get('/top-locations', authenticate, authorize('admin'), async (req, res) => {
    try {
        const limit = req.query.limit || 10;
        const data = await Report.getTopLocations(parseInt(limit));
        res.json({ success: true, data });
    } catch (error) {
        console.error('Analytics top locations error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// GET /api/analytics/avg-resolution
router.get('/avg-resolution', authenticate, authorize('admin'), async (req, res) => {
    try {
        const avgHours = await Report.getAvgResolutionTime();
        res.json({ success: true, data: { avgHours: Math.round(avgHours * 10) / 10 } });
    } catch (error) {
        console.error('Analytics avg resolution error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

module.exports = router;
