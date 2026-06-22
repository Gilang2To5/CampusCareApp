const pool = require('../config/db');

const Comment = {
    async create({ report_id, user_id, comment }) {
        const [result] = await pool.execute(
            'INSERT INTO comments (report_id, user_id, comment) VALUES (?, ?, ?)',
            [report_id, user_id, comment]
        );
        return result.insertId;
    },

    async findByReportId(reportId) {
        const [rows] = await pool.execute(
            `SELECT c.*, u.fullname as user_name, u.role as user_role 
             FROM comments c 
             JOIN users u ON c.user_id = u.id 
             WHERE c.report_id = ? 
             ORDER BY c.created_at ASC`,
            [reportId]
        );
        return rows;
    }
};

module.exports = Comment;
