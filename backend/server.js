require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { securityHeaders, sanitizeInput } = require('./middleware/security');

const app = express();
const PORT = process.env.PORT || 5000;

// =============================================
// Middleware
// =============================================

// CORS
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Security headers
app.use(securityHeaders);

// Body parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization
app.use(sanitizeInput);

// =============================================
// Static file serving
// =============================================

// Serve frontend pages
app.use(express.static(path.join(__dirname, '../frontend/public')));
app.use('/pages', express.static(path.join(__dirname, '../frontend/pages')));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../frontend/public/uploads')));

// =============================================
// API Routes
// =============================================

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/reports', require('./routes/comments'));
app.use('/api/analytics', require('./routes/analytics'));

// =============================================
// Page Routes (SPA-like navigation)
// =============================================

// Root serves landing page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/pages/index.html'));
});

// All page routes
const pages = [
    'login', 'register', 'dashboard', 'report-form', 'report-detail',
    'comments', 'dashboard-teknisi', 'update-repair', 'dashboard-admin',
    'manage-users', 'manage-technicians', 'manage-reports', 'analytics',
    'profil', 'notifikasi', 'pengaturan', 'laporan-saya',
    'tugas-saya', 'notifikasi-teknisi', 'profil-teknisi'
];

pages.forEach(page => {
    app.get(`/${page}`, (req, res) => {
        const filePath = path.join(__dirname, `../frontend/pages/${page}.html`);
        res.sendFile(filePath, (err) => {
            if (err) {
                res.status(404).send('Page not found');
            }
        });
    });
});

// =============================================
// Error Handling
// =============================================

// Multer error handling
app.use((err, req, res, next) => {
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'Ukuran file terlalu besar. Maksimal 5MB.' });
    }
    if (err.message && err.message.includes('Tipe file')) {
        return res.status(400).json({ success: false, message: err.message });
    }
    console.error('Server error:', err);
    res.status(500).json({ success: false, message: 'Terjadi kesalahan internal server.' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
});

// =============================================
// Start Server
// =============================================

app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════╗
║         🏫 CampusCare Server            ║
║    Facility Management System           ║
╠══════════════════════════════════════════╣
║  Server  : http://localhost:${PORT}        ║
║  API     : http://localhost:${PORT}/api     ║
║  Status  : Running ✅                    ║
╚══════════════════════════════════════════╝
    `);
});

module.exports = app;
