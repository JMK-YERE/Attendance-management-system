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
    const code = document.getElementById('resetCode').value.trim();
    const newPass = document.getElementById('resetNewPassword').value;
    const confirmPass = document.getElementById('resetConfirmPassword').value;

    if (!code || !newPass || !confirmPass) {
        showToast('Fill all fields', 'error');
        return;
    }

    if (newPass !== confirmPass) {
        showToast('Passwords do not match', 'error');
        return;
    }

    if (checkPasswordStrength(newPass) < 3) {
        showToast('Password is too weak', 'error');
        return;
    }

    const stored = localStorage.getItem(`reset_${email}`);
    if (!stored) {
        showToast('No reset request found', 'error');
        return;
    }

    const data = JSON.parse(stored);
    if (data.code !== parseInt(code) || Date.now() > data.expires) {
        showToast('Invalid or expired code', 'error');
        return;
    }

    try {
        const users = await dbGet(TABLES.users, { email });
        if (!users.length) {
            showToast('User not found', 'error');
            return;
        }

        await dbUpdate(TABLES.users, users[0].id, { password: newPass });
        localStorage.removeItem(`reset_${email}`);
        showToast('Password reset successfully!');
        hideModal('forgotModal');
        document.getElementById('forgotForm').reset();
        document.getElementById('resetSection').classList.add('hidden');
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Request Account
async function handleAccountRequest(e) {
    e.preventDefault();

    const data = {
        full_name: document.getElementById('regFullName').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        reg_number: document.getElementById('regNumber').value.trim(),
        phone: document.getElementById('regPhone').value.trim(),
        study_year: parseInt(document.getElementById('regStudyYear').value),
        program_type: document.getElementById('regProgramType').value,
        reason: document.getElementById('regReason').value.trim()
    };

    if (!data.full_name || !data.email || !data.reg_number ||
        !data.phone || !data.study_year || !data.program_type || !data.reason) {
        showToast('Fill all required fields', 'error');
        return;
    }

    if (!validateRegNumber(data.reg_number)) {
        showToast('Invalid registration number format (TYY-MM-XXXXX)', 'error');
        return;
    }

    // Get selected courses
    const selected = [];
    document.querySelectorAll('#regCoursesList input:checked').forEach(cb => {
        selected.push(cb.value);
    });

    if (data.program_type === 'regular' && !selected.length) {
        showToast('Select at least one course', 'error');
        return;
    }

    try {
        await dbInsert(TABLES.account_requests, {
            ...data,
            selected_courses: selected,
            status: 'pending'
        });

        showToast('Request submitted successfully!');
        hideModal('registerModal');
        document.getElementById('registerForm').reset();
        if (currentUser?.role === 'admin') loadAccountRequests();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Create User
async function handleCreateUser(e) {
    e.preventDefault();

    const role = document.getElementById('userRole').value;
    const name = document.getElementById('userFullName').value.trim();
    const email = document.getElementById('userEmail').value.trim();
    const reg = document.getElementById('userRegNumber').value.trim();

    if (!name || !email) {
        showToast('Fill all required fields', 'error');
        return;
    }

    if (role === 'student' && !reg) {
        showToast('Registration number required for students', 'error');
        return;
    }

    if (role === 'student' && !validateRegNumber(reg)) {
        showToast('Invalid registration number format', 'error');
        return;
    }

    try {
        const password = generatePassword(name);
        const userData = {
            name,
            email,
            password,
            role,
            phone: '+255000000000',
            status: 'active'
        };

        if (role === 'student') userData.reg_number = reg;

        await dbInsert(TABLES.users, userData);
        showToast(`User created! Password: ${password}`, 'success');
        hideModal('createUserModal');
        document.getElementById('createUserForm').reset();
        loadUsers();
        if (currentUser.role === 'admin') loadAdminDashboard();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Change Password
async function handleChangePassword(e) {
    e.preventDefault();

    const newPass = document.getElementById('newPassword').value;
    const confirm = document.getElementById('confirmPassword').value;

    if (newPass !== confirm) {
        showToast('Passwords do not match', 'error');
        return;
    }

    if (checkPasswordStrength(newPass) < 3) {
        showToast('Password is too weak', 'error');
        return;
    }

    try {
        await dbUpdate(TABLES.users, currentUser.id, { password: newPass });
        showToast('Password updated successfully!');
        hideModal('passwordModal');
        document.getElementById('passwordForm').reset();
        document.getElementById('passwordStrength').className = 'password-strength';
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// ============================================================
// EVENT BINDINGS
// ============================================================

document.getElementById('loginForm').addEventListener('submit', handleLogin);
document.getElementById('logoutBtn').addEventListener('click', logout);
document.getElementById('forgotPasswordLink').addEventListener('click', (e) => {
    e.preventDefault();
    showModal('forgotModal');
});
document.getElementById('registerAccountLink').addEventListener('click', (e) => {
    e.preventDefault();
    showModal('registerModal');
});
document.getElementById('changePasswordBtn').addEventListener('click', () => {
    showModal('passwordModal');
});
document.getElementById('forgotForm').addEventListener('submit', handleForgotPassword);
document.getElementById('registerForm').addEventListener('submit', handleAccountRequest);
document.getElementById('createUserForm').addEventListener('submit', handleCreateUser);
document.getElementById('passwordForm').addEventListener('submit', handleChangePassword);

// ============================================================
// INIT - Check saved session
// ============================================================
(function initAuth() {
    const saved = sessionStorage.getItem('user');
    if (saved) {
        try {
            currentUser = JSON.parse(saved);
            document.getElementById('loginPage').style.display = 'none';
            document.getElementById('dashboard').style.display = 'flex';
            document.getElementById('userNameDisplay').textContent = currentUser.name;
            document.getElementById('userRoleDisplay').textContent = currentUser.role;

            updateSidebar(currentUser.role);
            updateDateTime();
            setInterval(updateDateTime, 1000);

            if (currentUser.role === 'student') {
                document.getElementById('studentDashboard').style.display = 'block';
                document.getElementById('adminDashboard').style.display = 'none';
                loadStudentDashboard();
            } else {
                document.getElementById('studentDashboard').style.display = 'none';
                document.getElementById('adminDashboard').style.display = 'block';
                loadAdminDashboard();
            }

            loadAllData();
            resetSessionTimeout();
        } catch (e) {
            sessionStorage.removeItem('user');
        }
    }
})();
