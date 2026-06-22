-- CampusCare Database Schema
-- Sistem Pelaporan dan Monitoring Kerusakan Fasilitas Kampus

CREATE DATABASE IF NOT EXISTS campuscare_db;
USE campuscare_db;

-- =============================================
-- Table: users
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    fullname VARCHAR(100) NOT NULL,
    nim VARCHAR(20) DEFAULT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(20) DEFAULT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('mahasiswa', 'teknisi', 'admin') NOT NULL DEFAULT 'mahasiswa',
    division VARCHAR(100) DEFAULT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role),
    INDEX idx_users_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- Table: reports
-- =============================================
CREATE TABLE IF NOT EXISTS reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ticket_number VARCHAR(20) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category ENUM('Listrik', 'AC', 'Proyektor', 'Komputer', 'Internet', 'Meja', 'Kursi', 'Toilet', 'Lainnya') NOT NULL,
    location VARCHAR(100) NOT NULL,
    room VARCHAR(100) NOT NULL,
    priority ENUM('Rendah', 'Sedang', 'Tinggi', 'Darurat') NOT NULL DEFAULT 'Sedang',
    status ENUM('Menunggu', 'Diterima', 'Ditugaskan', 'Dikerjakan', 'Menunggu Sparepart', 'Selesai', 'Ditolak') NOT NULL DEFAULT 'Menunggu',
    user_id INT NOT NULL,
    technician_id INT DEFAULT NULL,
    admin_notes TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL DEFAULT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_reports_ticket (ticket_number),
    INDEX idx_reports_status (status),
    INDEX idx_reports_user (user_id),
    INDEX idx_reports_technician (technician_id),
    INDEX idx_reports_category (category),
    INDEX idx_reports_priority (priority),
    INDEX idx_reports_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- Table: report_images
-- =============================================
CREATE TABLE IF NOT EXISTS report_images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    image_path VARCHAR(500) NOT NULL,
    type ENUM('damage', 'before', 'after') NOT NULL DEFAULT 'damage',
    uploaded_by INT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_images_report (report_id),
    INDEX idx_images_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- Table: comments
-- =============================================
CREATE TABLE IF NOT EXISTS comments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    user_id INT NOT NULL,
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_comments_report (report_id),
    INDEX idx_comments_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- Table: activity_logs
-- =============================================
CREATE TABLE IF NOT EXISTS activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT DEFAULT NULL,
    report_id INT DEFAULT NULL,
    activity VARCHAR(500) NOT NULL,
    details TEXT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
    INDEX idx_logs_user (user_id),
    INDEX idx_logs_report (report_id),
    INDEX idx_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================
-- Default Admin User
-- Password: admin123 (bcrypt hashed)
-- =============================================
INSERT INTO users (fullname, email, password, role, is_active) VALUES
('Administrator', 'admin@campuscare.id', '$2b$10$7vga80BfdsYlo79Yj6jRlu1tZdf38Md8AGLlpMjnz2tBE89/avdUG', 'admin', 1);

-- Sample Teknisi
INSERT INTO users (fullname, email, password, role, division, is_active) VALUES
('Teknisi Listrik', 'teknisi1@campuscare.id', '$2b$10$7vga80BfdsYlo79Yj6jRlu1tZdf38Md8AGLlpMjnz2tBE89/avdUG', 'teknisi', 'Listrik & Elektronik', 1),
('Teknisi IT', 'teknisi2@campuscare.id', '$2b$10$7vga80BfdsYlo79Yj6jRlu1tZdf38Md8AGLlpMjnz2tBE89/avdUG', 'teknisi', 'IT & Jaringan', 1);
