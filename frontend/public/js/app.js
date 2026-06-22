/**
 * CampusCare - Shared Application Utilities
 * API client, auth management, and UI helpers
 */

const API_BASE = '/api';

// =============================================
// API Client
// =============================================
const api = {
    getToken() {
        return localStorage.getItem('cc_token');
    },

    setToken(token) {
        localStorage.setItem('cc_token', token);
    },

    getUser() {
        const user = localStorage.getItem('cc_user');
        return user ? JSON.parse(user) : null;
    },

    setUser(user) {
        localStorage.setItem('cc_user', JSON.stringify(user));
    },

    logout() {
        localStorage.removeItem('cc_token');
        localStorage.removeItem('cc_user');
        window.location.href = '/login';
    },

    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const token = this.getToken();

        const config = {
            headers: {
                ...options.headers
            },
            ...options
        };

        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }

        // Don't set Content-Type for FormData (browser sets it with boundary)
        if (!(options.body instanceof FormData)) {
            config.headers['Content-Type'] = 'application/json';
            if (options.body && typeof options.body === 'object') {
                config.body = JSON.stringify(options.body);
            }
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (response.status === 401) {
                // Jangan panggil logout (yang me-refresh halaman) jika sedang di halaman login
                if (window.location.pathname !== '/login') {
                    this.logout();
                }
                return data;
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, message: 'Koneksi ke server gagal.' };
        }
    },

    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },

    post(endpoint, body) {
        if (body instanceof FormData) {
            return this.request(endpoint, { method: 'POST', body });
        }
        return this.request(endpoint, { method: 'POST', body });
    },

    put(endpoint, body) {
        return this.request(endpoint, { method: 'PUT', body });
    },

    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};

// =============================================
// Auth Guard
// =============================================
function requireAuth(allowedRoles = []) {
    const token = api.getToken();
    const user = api.getUser();

    if (!token || !user) {
        window.location.href = '/login';
        return false;
    }

    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        // Redirect to appropriate dashboard
        redirectToDashboard(user.role);
        return false;
    }

    return true;
}

function redirectToDashboard(role) {
    switch (role) {
        case 'admin': window.location.href = '/dashboard-admin'; break;
        case 'teknisi': window.location.href = '/dashboard-teknisi'; break;
        default: window.location.href = '/dashboard'; break;
    }
}

function requireGuest() {
    const token = api.getToken();
    const user = api.getUser();
    if (token && user) {
        redirectToDashboard(user.role);
        return false;
    }
    return true;
}

// =============================================
// UI Helpers
// =============================================
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px]">
                ${type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info'}
            </span>
            <span>${message}</span>
        </div>
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.transition = 'all 0.3s ease-in';
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function setLoading(btn, loading, originalText = '') {
    if (loading) {
        btn.disabled = true;
        btn.dataset.originalText = btn.innerHTML;
        btn.innerHTML = `<span class="animate-spin material-symbols-outlined text-[18px]">progress_activity</span> Memproses...`;
    } else {
        btn.disabled = false;
        btn.innerHTML = btn.dataset.originalText || originalText;
    }
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', {
        day: 'numeric', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}

function getStatusBadge(status) {
    const map = {
        'Menunggu': { class: 'badge-pending', dot: 'bg-blue-600', label: 'Menunggu' },
        'Diterima': { class: 'badge-progress', dot: 'bg-yellow-600', label: 'Diterima' },
        'Ditugaskan': { class: 'badge-progress', dot: 'bg-yellow-600', label: 'Ditugaskan' },
        'Dikerjakan': { class: 'badge-progress', dot: 'bg-orange-500', label: 'Dikerjakan' },
        'Menunggu Sparepart': { class: 'badge-progress', dot: 'bg-yellow-600', label: 'Menunggu Sparepart' },
        'Selesai': { class: 'badge-completed', dot: 'bg-green-600', label: 'Selesai' },
        'Ditolak': { class: 'badge-rejected', dot: 'bg-red-600', label: 'Ditolak' }
    };
    const s = map[status] || map['Menunggu'];
    return `<span class="badge ${s.class}"><span class="w-2 h-2 rounded-full ${s.dot}"></span>${s.label}</span>`;
}

function getPriorityBadge(priority) {
    const map = {
        'Rendah': 'badge-rendah',
        'Sedang': 'badge-sedang',
        'Tinggi': 'badge-tinggi',
        'Darurat': 'badge-darurat'
    };
    return `<span class="badge ${map[priority] || 'badge-sedang'}">${priority}</span>`;
}

// =============================================
// Sidebar Component
// =============================================
function renderSidebar(activePage = 'dashboard') {
    const user = api.getUser();
    if (!user) return '';

    const navItems = {
        mahasiswa: [
            { id: 'dashboard', icon: 'dashboard', label: 'Dashboard', href: '/dashboard' },
            { id: 'reports', icon: 'description', label: 'Laporan Saya', href: '/dashboard' },
            { id: 'notifikasi', icon: 'notifications', label: 'Notifikasi', href: '/dashboard' },
            { id: 'profil', icon: 'person', label: 'Profil', href: '/dashboard' },
            { id: 'pengaturan', icon: 'settings', label: 'Pengaturan', href: '/dashboard' }
        ],
        teknisi: [
            { id: 'dashboard', icon: 'dashboard', label: 'Dashboard', href: '/dashboard-teknisi' },
            { id: 'tasks', icon: 'assignment', label: 'Tugas Saya', href: '/dashboard-teknisi' },
            { id: 'notifikasi', icon: 'notifications', label: 'Notifikasi', href: '/dashboard-teknisi' },
            { id: 'profil', icon: 'person', label: 'Profil', href: '/dashboard-teknisi' }
        ],
        admin: [
            { id: 'dashboard', icon: 'dashboard', label: 'Dashboard', href: '/dashboard-admin' },
            { id: 'manage-reports', icon: 'description', label: 'Kelola Laporan', href: '/manage-reports' },
            { id: 'manage-users', icon: 'group', label: 'Kelola User', href: '/manage-users' },
            { id: 'manage-technicians', icon: 'engineering', label: 'Kelola Teknisi', href: '/manage-technicians' },
            { id: 'analytics', icon: 'analytics', label: 'Analitik', href: '/analytics' },
            { id: 'pengaturan', icon: 'settings', label: 'Pengaturan', href: '/dashboard-admin' }
        ]
    };

    const items = navItems[user.role] || navItems.mahasiswa;

    return items.map(item => {
        const isActive = activePage === item.id;
        const activeClass = isActive
            ? 'bg-primary-container text-on-primary-container border-l-4 border-primary rounded-r-md'
            : 'text-surface-variant hover:text-white hover:bg-on-secondary-fixed-variant rounded-md';
        return `<a href="${item.href}" class="flex items-center gap-md ${activeClass} px-4 py-3 transition-all">
            <span class="material-symbols-outlined">${item.icon}</span>
            <span class="text-label-md">${item.label}</span>
        </a>`;
    }).join('');
}

// Populate sidebar user info
function updateUserInfo() {
    const user = api.getUser();
    if (!user) return;

    const nameEls = document.querySelectorAll('[data-user-name]');
    const roleEls = document.querySelectorAll('[data-user-role]');
    const emailEls = document.querySelectorAll('[data-user-email]');

    nameEls.forEach(el => el.textContent = user.fullname);
    roleEls.forEach(el => el.textContent = user.role === 'mahasiswa' ? `${user.nim || 'Mahasiswa'}` : user.role.charAt(0).toUpperCase() + user.role.slice(1));
    emailEls.forEach(el => el.textContent = user.email);
}

// Global Logout Modal
function confirmLogout() {
    let modal = document.getElementById('globalLogoutModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'globalLogoutModal';
        modal.className = 'fixed inset-0 z-[9999] bg-[#0b1c30]/50 backdrop-blur-sm opacity-0 pointer-events-none transition-opacity duration-300 flex items-center justify-center p-4';
        modal.innerHTML = `
            <div class="bg-white rounded-xl shadow-xl w-full max-w-sm scale-95 translate-y-4 transition-all duration-300 flex flex-col overflow-hidden" id="globalLogoutModalContent">
                <div class="p-6 text-center">
                    <div class="w-16 h-16 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-4 text-error">
                        <span class="material-symbols-outlined text-3xl">logout</span>
                    </div>
                    <h3 class="text-headline-sm text-on-surface mb-2">Konfirmasi Logout</h3>
                    <p class="text-body-sm text-on-surface-variant">Apakah Anda yakin ingin keluar dari sesi ini? Anda harus login kembali untuk mengakses sistem.</p>
                </div>
                <div class="bg-surface p-4 flex gap-3 border-t border-outline-variant">
                    <button class="flex-1 py-2.5 rounded-lg border border-outline-variant text-label-md hover:bg-surface-container transition-colors" onclick="closeLogoutModal()">Batal</button>
                    <button class="flex-1 py-2.5 rounded-lg bg-error text-white text-label-md hover:bg-error/90 transition-colors shadow-sm" onclick="api.logout()">Ya, Keluar</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    
    // Show modal
    modal.classList.remove('opacity-0', 'pointer-events-none');
    setTimeout(() => {
        document.getElementById('globalLogoutModalContent').classList.remove('scale-95', 'translate-y-4');
    }, 10);
}

window.closeLogoutModal = function() {
    const modal = document.getElementById('globalLogoutModal');
    if (modal) {
        document.getElementById('globalLogoutModalContent').classList.add('scale-95', 'translate-y-4');
        setTimeout(() => {
            modal.classList.add('opacity-0', 'pointer-events-none');
        }, 150);
    }
}

// Init common page elements
document.addEventListener('DOMContentLoaded', () => {
    updateUserInfo();

    // Global event delegation for logout buttons
    document.body.addEventListener('click', (e) => {
        const logoutBtn = e.target.closest('[data-action="logout"]');
        if (logoutBtn) {
            e.preventDefault();
            confirmLogout();
        }
    });
});
// =============================================
// Live Clock and Dynamic Greeting
// =============================================
function initLiveClock() {
    const timeEl = document.getElementById('live-time');
    const dateEl = document.getElementById('live-date');
    const greetingEl = document.getElementById('live-greeting');
    const greetingIcon = document.getElementById('live-greeting-icon');

    if (!timeEl && !dateEl && !greetingEl) return;

    function updateClock() {
        const now = new Date();
        
        // Time
        if (timeEl) {
            timeEl.textContent = now.toLocaleTimeString('id-ID', {
                hour: '2-digit', 
                minute: '2-digit'
            });
        }
        
        // Date
        if (dateEl) {
            dateEl.textContent = now.toLocaleDateString('id-ID', {
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric'
            });
        }
        
        // Greeting
        if (greetingEl || greetingIcon) {
            const hour = now.getHours();
            let greeting = 'Selamat Malam';
            let icon = 'bedtime';
            let color = 'text-indigo-500';

            if (hour >= 5 && hour < 11) {
                greeting = 'Selamat Pagi';
                icon = 'routine';
                color = 'text-orange-500';
            } else if (hour >= 11 && hour < 15) {
                greeting = 'Selamat Siang';
                icon = 'light_mode';
                color = 'text-yellow-500';
            } else if (hour >= 15 && hour < 18) {
                greeting = 'Selamat Sore';
                icon = 'partly_cloudy_day';
                color = 'text-orange-400';
            }

            if (greetingEl) greetingEl.textContent = greeting + ',';
            if (greetingIcon) {
                greetingIcon.textContent = icon;
                greetingIcon.className = `material-symbols-outlined text-[20px] ${color}`;
            }
        }
    }

    updateClock();
    setInterval(updateClock, 1000);
}

// Ensure it runs after DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLiveClock);
} else {
    initLiveClock();
}

// =============================================
// App Settings (Dark Mode, Animations, etc.)
// =============================================
function initSettings() {
    const isDarkMode = localStorage.getItem('cc_darkmode') === 'true';
    const isAnimDisabled = localStorage.getItem('cc_disable_anim') === 'true';

    // Apply settings globally first
    applyDarkMode(isDarkMode);
    applyAnimations(!isAnimDisabled);

    // If we are on the settings page, update the toggles
    const darkToggle = document.getElementById('setting-darkmode');
    const animToggle = document.getElementById('setting-anim');

    if (darkToggle) {
        darkToggle.checked = isDarkMode;
        darkToggle.addEventListener('change', (e) => {
            const enabled = e.target.checked;
            localStorage.setItem('cc_darkmode', enabled);
            applyDarkMode(enabled);
        });
    }

    if (animToggle) {
        animToggle.checked = !isAnimDisabled;
        animToggle.addEventListener('change', (e) => {
            const enabled = e.target.checked; // checked means animations are ENABLED
            localStorage.setItem('cc_disable_anim', !enabled);
            applyAnimations(enabled);
        });
    }
}

function applyDarkMode(enabled) {
    if (enabled) {
        document.documentElement.classList.add('dark-theme-active');
        if (!document.getElementById('dark-mode-style')) {
            const style = document.createElement('style');
            style.id = 'dark-mode-style';
            // Use invert & hue-rotate filter on html, but revert on images/videos
            style.innerHTML = `
                html.dark-theme-active {
                    filter: invert(1) hue-rotate(180deg);
                    background-color: #0b1c30;
                }
                html.dark-theme-active img, 
                html.dark-theme-active video,
                html.dark-theme-active .no-invert {
                    filter: invert(1) hue-rotate(180deg);
                }
            `;
            document.head.appendChild(style);
        }
    } else {
        document.documentElement.classList.remove('dark-theme-active');
    }
}

function applyAnimations(enabled) {
    if (!enabled) {
        document.documentElement.classList.add('animations-disabled');
        if (!document.getElementById('disable-anim-style')) {
            const style = document.createElement('style');
            style.id = 'disable-anim-style';
            style.innerHTML = `
                .animations-disabled *, .animations-disabled *::before, .animations-disabled *::after {
                    transition: none !important;
                    animation: none !important;
                }
            `;
            document.head.appendChild(style);
        }
    } else {
        document.documentElement.classList.remove('animations-disabled');
    }
}

function confirmDeleteAccount() {
    if (confirm('Apakah Anda yakin ingin menghapus akun? Aksi ini permanen dan tidak dapat dibatalkan.')) {
        alert('Permintaan penghapusan akun telah diterima dan sedang diproses oleh Administrator.');
    }
}

// Add initSettings to DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    initSettings();
});

// =============================================
// Mobile Sidebar Navigation
// =============================================
function initMobileSidebar() {
    const sidebar = document.getElementById('main-sidebar');
    const toggleBtn = document.getElementById('sidebar-toggle');
    
    if (!sidebar || !toggleBtn) return; // Exit if not on a dashboard page

    // Create backdrop overlay
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-on-background/50 z-[55] hidden md:hidden transition-opacity duration-300 opacity-0';
    overlay.id = 'sidebar-overlay';
    document.body.appendChild(overlay);

    function openSidebar() {
        sidebar.classList.remove('-translate-x-full');
        overlay.classList.remove('hidden');
        // Small delay to allow display:block to apply before animating opacity
        setTimeout(() => overlay.classList.remove('opacity-0'), 10);
        document.body.style.overflow = 'hidden'; // Prevent background scrolling
    }

    function closeSidebar() {
        sidebar.classList.add('-translate-x-full');
        overlay.classList.add('opacity-0');
        setTimeout(() => overlay.classList.add('hidden'), 300); // Wait for transition
        document.body.style.overflow = '';
    }

    toggleBtn.addEventListener('click', openSidebar);
    overlay.addEventListener('click', closeSidebar);

    // Close sidebar when clicking a link (useful for mobile)
    sidebar.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth < 768) {
                closeSidebar();
            }
        });
    });
}

// Add initMobileSidebar to DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    initMobileSidebar();
});
