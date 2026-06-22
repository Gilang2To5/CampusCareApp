const pool = require('../config/db');

const ActivityLog = {
    async create({ user_id, report_id, activity, details = null }) {
        const [result] = await pool.execute(
            'INSERT INTO activity_logs (user_id, report_id, activity, details) VALUES (?, ?, ?, ?)',
            [user_id, report_id || null, activity, details]
        );
        return result.insertId;
    },

    async findByReportId(reportId) {
        const [rows] = await pool.execute(
            `SELECT al.*, u.fullname as user_name, u.role as user_role 
             FROM activity_logs al 
             LEFT JOIN users u ON al.user_id = u.id 
             WHERE al.report_id = ? 
             ORDER BY al.created_at ASC`,
            [reportId]
        );
        return rows;
    },

    async findByUserId(userId, limit = 20) {
        const [rows] = await pool.execute(
            'SELECT * FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
            [userId, limit]
        );
        return rows;
    }
};

module.exports = ActivityLog;
