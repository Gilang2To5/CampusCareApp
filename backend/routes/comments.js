const express = require('express');
const router = express.Router();
const Comment = require('../models/Comment');
const ActivityLog = require('../models/ActivityLog');
const { authenticate } = require('../middleware/auth');

// GET /api/reports/:reportId/comments
router.get('/:reportId/comments', authenticate, async (req, res) => {
    try {
        const comments = await Comment.findByReportId(req.params.reportId);
        res.json({ success: true, data: comments });
    } catch (error) {
        console.error('Get comments error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

// POST /api/reports/:reportId/comments
router.post('/:reportId/comments', authenticate, async (req, res) => {
    try {
        const { comment } = req.body;
        if (!comment || comment.trim() === '') {
            return res.status(400).json({ success: false, message: 'Komentar tidak boleh kosong.' });
        }

        const commentId = await Comment.create({
            report_id: parseInt(req.params.reportId),
            user_id: req.user.id,
            comment: comment.trim()
        });

        await ActivityLog.create({
            user_id: req.user.id,
            report_id: parseInt(req.params.reportId),
            activity: 'Komentar ditambahkan',
            details: comment.substring(0, 100)
        });

        res.status(201).json({ success: true, message: 'Komentar berhasil ditambahkan.', data: { id: commentId } });
    } catch (error) {
        console.error('Create comment error:', error);
        res.status(500).json({ success: false, message: 'Terjadi kesalahan server.' });
    }
});

module.exports = router;
