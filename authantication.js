// ============================================================
// AUTHENTICATION
// ============================================================

let currentUser = null;
let sessionTimer = null;

// Login
async function handleLogin(e) {
    e.preventDefault();
    const loginId = document.getElementById('loginId').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!loginId || !password) {
        showToast('Please fill all fields', 'error');
        return;
    }

    try {
        const users = await dbGet(TABLES.users);
        const user = users.find(u =>
            (u.email === loginId || u.reg_number === loginId) &&
            u.password === password
        );

        if (!user) {
            showToast('Invalid credentials', 'error');
            return;
        }

        currentUser = user;
        sessionStorage.setItem('user', JSON.stringify(user));

        // Show dashboard
        document.getElementById('loginPage').style.display = 'none';
        document.getElementById('dashboard').style.display = 'flex';

        // Update UI
        document.getElementById('userNameDisplay').textContent = user.name || user.reg_number;
        document.getElementById('userRoleDisplay').textContent = user.role;

        // Update sidebar
        updateSidebar(user.role);

        // Start time
        updateDateTime();
        setInterval(updateDateTime, 1000);

        // Load data
        if (user.role === 'student') {
            document.getElementById('studentDashboard').style.display = 'block';
            document.getElementById('adminDashboard').style.display = 'none';
            loadStudentDashboard();
        } else {
            document.getElementById('studentDashboard').style.display = 'none';
            document.getElementById('adminDashboard').style.display = 'block';
            loadAdminDashboard();
        }

        // Load all data
        loadAllData();

        // Start session timeout
        resetSessionTimeout();

        showToast(`Welcome ${user.name}!`, 'success');

    } catch (error) {
        showToast('Login error: ' + error.message, 'error');
    }
}

// Logout
function logout() {
    sessionStorage.removeItem('user');
    currentUser = null;
    if (sessionTimer) clearTimeout(sessionTimer);
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('loginPage').style.display = 'flex';
    document.getElementById('loginForm').reset();
    showToast('Logged out successfully');
}

// Update Sidebar based on role
function updateSidebar(role) {
    document.querySelectorAll('.nav-item').forEach(el => {
        el.style.display = el.classList.contains(role) ? 'list-item' : 'none';
    });

    // Also show common items
    document.querySelectorAll('.nav-item.admin.instructor.student').forEach(el => {
        el.style.display = 'list-item';
    });
}

// Session Timeout
function resetSessionTimeout() {
    if (sessionTimer) clearTimeout(sessionTimer);
    const timeout = parseInt(localStorage.getItem('sessionTimeout')) || 15;
    sessionTimer = setTimeout(() => {
        showToast('Session expired due to inactivity', 'error');
        logout();
    }, timeout * 60 * 1000);
}

// Reset timeout on user activity
document.addEventListener('mousemove', resetSessionTimeout);
document.addEventListener('keydown', resetSessionTimeout);
document.addEventListener('click', resetSessionTimeout);

// Update Date/Time
function updateDateTime() {
    const now = new Date();
    document.getElementById('currentDateTime').textContent = now.toLocaleString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}

// Forgot Password
async function handleForgotPassword(e) {
    e.preventDefault();
    const email = document.getElementById('resetEmail').value.trim();

    if (!email) {
        showToast('Enter your email', 'error');
        return;
    }

    try {
        const users = await dbGet(TABLES.users, { email });
        if (!users.length) {
            showToast('Email not found', 'error');
            return;
        }

        const code = generateCode(6);
        localStorage.setItem(`reset_${email}`, JSON.stringify({
            code,
            expires: Date.now() + 30 * 60000
        }));

        document.getElementById('resetSection').classList.remove('hidden');
        showToast(`Reset code sent! Check console (Code: ${code})`, 'info');

        document.getElementById('resetPasswordBtn').onclick = async function() {
            await handleResetPassword(email);
        };

    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Reset Password
async function handleResetPassword(email) {
   
