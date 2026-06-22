const pool = require('../config/db');
const bcrypt = require('bcrypt');

const User = {
    // Create a new user
    async create({ fullname, nim, email, phone, password, role = 'mahasiswa' }) {
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await pool.execute(
            'INSERT INTO users (fullname, nim, email, phone, password, role) VALUES (?, ?, ?, ?, ?, ?)',
            [fullname, nim || null, email, phone || null, hashedPassword, role]
        );
        return result.insertId;
    },

    // Find user by email
    async findByEmail(email) {
        const [rows] = await pool.execute('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
        return rows[0] || null;
    },

    // Find user by ID
    async findById(id) {
        const [rows] = await pool.execute(
            'SELECT id, fullname, nim, email, phone, role, division, is_active, created_at FROM users WHERE id = ?',
            [id]
        );
        return rows[0] || null;
    },

    // Find all users (admin)
    async findAll(filters = {}) {
        let query = 'SELECT id, fullname, nim, email, phone, role, division, is_active, created_at FROM users WHERE 1=1';
        const params = [];

        if (filters.role) {
            query += ' AND role = ?';
            params.push(filters.role);
        }
        if (filters.is_active !== undefined) {
            query += ' AND is_active = ?';
            params.push(filters.is_active);
        }
        if (filters.search) {
            query += ' AND (fullname LIKE ? OR email LIKE ? OR nim LIKE ?)';
            const searchTerm = `%${filters.search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        query += ' ORDER BY created_at DESC';
        const [rows] = await pool.execute(query, params);
        return rows;
    },

    // Update user
    async update(id, data) {
        const fields = [];
        const params = [];

        if (data.fullname) { fields.push('fullname = ?'); params.push(data.fullname); }
        if (data.nim !== undefined) { fields.push('nim = ?'); params.push(data.nim); }
        if (data.email) { fields.push('email = ?'); params.push(data.email); }
        if (data.phone !== undefined) { fields.push('phone = ?'); params.push(data.phone); }
        if (data.role) { fields.push('role = ?'); params.push(data.role); }
        if (data.division !== undefined) { fields.push('division = ?'); params.push(data.division); }
        if (data.password) {
            const hashedPassword = await bcrypt.hash(data.password, 10);
            fields.push('password = ?');
            params.push(hashedPassword);
        }
        if (data.is_active !== undefined) { fields.push('is_active = ?'); params.push(data.is_active); }

        if (fields.length === 0) return false;

        params.push(id);
        const [result] = await pool.execute(
            `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
            params
        );
        return result.affectedRows > 0;
    },

    // Deactivate user
    async deactivate(id) {
        const [result] = await pool.execute('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
        return result.affectedRows > 0;
    },

    // Verify password
    async verifyPassword(plainPassword, hashedPassword) {
        return bcrypt.compare(plainPassword, hashedPassword);
    },

    // Count users by role
    async countByRole() {
        const [rows] = await pool.execute(
            'SELECT role, COUNT(*) as count FROM users WHERE is_active = 1 GROUP BY role'
        );
        return rows;
    },

    // Get active technicians
    async getActiveTechnicians() {
        const [rows] = await pool.execute(
            'SELECT id, fullname, email, division FROM users WHERE role = ? AND is_active = 1',
            ['teknisi']
        );
        return rows;
    }
};

module.exports = User;
