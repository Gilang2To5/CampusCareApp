const pool = require('../config/db');

const Report = {
    // Generate unique ticket number
    async generateTicketNumber() {
        const year = new Date().getFullYear();
        const [rows] = await pool.execute(
            'SELECT COUNT(*) as count FROM reports WHERE YEAR(created_at) = ?',
            [year]
        );
        const count = rows[0].count + 1;
        return `CC-${year}-${String(count).padStart(4, '0')}`;
    },

    // Create new report
    async create({ title, description, category, location, room, priority, user_id }) {
        const ticket_number = await this.generateTicketNumber();
        const [result] = await pool.execute(
            `INSERT INTO reports (ticket_number, title, description, category, location, room, priority, user_id) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [ticket_number, title, description, category, location, room, priority, user_id]
        );
        return { id: result.insertId, ticket_number };
    },

    // Find report by ID with details
    async findById(id) {
        const [rows] = await pool.execute(
            `SELECT r.*, 
                    u.fullname as reporter_name, u.nim as reporter_nim, u.email as reporter_email,
                    t.fullname as technician_name, t.email as technician_email, t.division as technician_division
             FROM reports r
             JOIN users u ON r.user_id = u.id
             LEFT JOIN users t ON r.technician_id = t.id
             WHERE r.id = ?`,
            [id]
        );
        if (!rows[0]) return null;

        // Get images
        const [images] = await pool.execute(
            'SELECT * FROM report_images WHERE report_id = ? ORDER BY created_at',
            [id]
        );
        rows[0].images = images;

        // Get activity timeline
        const [logs] = await pool.execute(
            `SELECT al.*, u.fullname as user_name, u.role as user_role 
             FROM activity_logs al 
             LEFT JOIN users u ON al.user_id = u.id 
             WHERE al.report_id = ? ORDER BY al.created_at ASC`,
            [id]
        );
        rows[0].timeline = logs;

        return rows[0];
    },

    // Find reports by user
    async findByUserId(userId, filters = {}) {
        let query = `SELECT r.*, u.fullname as reporter_name 
                     FROM reports r JOIN users u ON r.user_id = u.id 
                     WHERE r.user_id = ?`;
        const params = [userId];

        if (filters.status) {
            query += ' AND r.status = ?';
            params.push(filters.status);
        }

        query += ' ORDER BY r.created_at DESC';
        const [rows] = await pool.execute(query, params);
        return rows;
    },

    // Find reports by technician
    async findByTechnicianId(techId, filters = {}) {
        let query = `SELECT r.*, u.fullname as reporter_name, u.email as reporter_email
                     FROM reports r JOIN users u ON r.user_id = u.id 
                     WHERE r.technician_id = ?`;
        const params = [techId];

        if (filters.status) {
            query += ' AND r.status = ?';
            params.push(filters.status);
        }

        query += ' ORDER BY r.created_at DESC';
        const [rows] = await pool.execute(query, params);
        return rows;
    },

    // Find all reports (admin) with filters
    async findAll(filters = {}) {
        let query = `SELECT r.*, u.fullname as reporter_name, t.fullname as technician_name
                     FROM reports r 
                     JOIN users u ON r.user_id = u.id
                     LEFT JOIN users t ON r.technician_id = t.id
                     WHERE 1=1`;
        const params = [];

        if (filters.status) {
            query += ' AND r.status = ?';
            params.push(filters.status);
        }
        if (filters.category) {
            query += ' AND r.category = ?';
            params.push(filters.category);
        }
        if (filters.priority) {
            query += ' AND r.priority = ?';
            params.push(filters.priority);
        }
        if (filters.search) {
            query += ' AND (r.title LIKE ? OR r.ticket_number LIKE ? OR r.location LIKE ?)';
            const s = `%${filters.search}%`;
            params.push(s, s, s);
        }

        query += ' ORDER BY r.created_at DESC';

        if (filters.limit) {
            query += ' LIMIT ?';
            params.push(parseInt(filters.limit));
        }

        const [rows] = await pool.execute(query, params);
        return rows;
    },

    // Update status
    async updateStatus(id, status, adminNotes = null) {
        const updates = ['status = ?'];
        const params = [status];

        if (adminNotes) {
            updates.push('admin_notes = ?');
            params.push(adminNotes);
        }
        if (status === 'Selesai') {
            updates.push('completed_at = NOW()');
        }

        params.push(id);
        const [result] = await pool.execute(
            `UPDATE reports SET ${updates.join(', ')} WHERE id = ?`,
            params
        );
        return result.affectedRows > 0;
    },

    // Assign technician
    async assignTechnician(reportId, technicianId) {
        const [result] = await pool.execute(
            "UPDATE reports SET technician_id = ?, status = 'Ditugaskan' WHERE id = ?",
            [technicianId, reportId]
        );
        return result.affectedRows > 0;
    },

    // Add image
    async addImage(reportId, imagePath, type, uploadedBy) {
        const [result] = await pool.execute(
            'INSERT INTO report_images (report_id, image_path, type, uploaded_by) VALUES (?, ?, ?, ?)',
            [reportId, imagePath, type, uploadedBy]
        );
        return result.insertId;
    },

    // Get statistics
    async getStatistics(userId = null) {
        let whereClause = '';
        const params = [];
        if (userId) {
            whereClause = 'WHERE user_id = ?';
            params.push(userId);
        }

        const [total] = await pool.execute(`SELECT COUNT(*) as count FROM reports ${whereClause}`, params);
        const [byStatus] = await pool.execute(
            `SELECT status, COUNT(*) as count FROM reports ${whereClause} GROUP BY status`,
            params
        );
        return {
            total: total[0].count,
            byStatus: byStatus
        };
    },

    // Analytics: by category
    async getByCategory() {
        const [rows] = await pool.execute(
            'SELECT category, COUNT(*) as count FROM reports GROUP BY category ORDER BY count DESC'
        );
        return rows;
    },

    // Analytics: by month
    async getByMonth(year = new Date().getFullYear()) {
        const [rows] = await pool.execute(
            `SELECT MONTH(created_at) as month, COUNT(*) as count 
             FROM reports WHERE YEAR(created_at) = ? 
             GROUP BY MONTH(created_at) ORDER BY month`,
            [year]
        );
        return rows;
    },

    // Analytics: top locations
    async getTopLocations(limit = 10) {
        const [rows] = await pool.execute(
            'SELECT location, room, COUNT(*) as count FROM reports GROUP BY location, room ORDER BY count DESC LIMIT ?',
            [limit]
        );
        return rows;
    },

    // Analytics: average resolution time
    async getAvgResolutionTime() {
        const [rows] = await pool.execute(
            `SELECT AVG(TIMESTAMPDIFF(HOUR, created_at, completed_at)) as avg_hours 
             FROM reports WHERE status = 'Selesai' AND completed_at IS NOT NULL`
        );
        return rows[0].avg_hours || 0;
    },

    // Technician stats
    async getTechnicianStats(techId) {
        const [active] = await pool.execute(
            "SELECT COUNT(*) as count FROM reports WHERE technician_id = ? AND status NOT IN ('Selesai', 'Ditolak')",
            [techId]
        );
        const [completed] = await pool.execute(
            "SELECT COUNT(*) as count FROM reports WHERE technician_id = ? AND status = 'Selesai'",
            [techId]
        );
        const [today] = await pool.execute(
            "SELECT COUNT(*) as count FROM reports WHERE technician_id = ? AND DATE(updated_at) = CURDATE()",
            [techId]
        );
        return {
            active: active[0].count,
            completed: completed[0].count,
            today: today[0].count
        };
    }
};

module.exports = Report;
