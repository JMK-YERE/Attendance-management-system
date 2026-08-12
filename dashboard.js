// ============================================================
// DASHBOARD FUNCTIONS
// ============================================================

// Load Admin Dashboard
async function loadAdminDashboard() {
    try {
        const [users, venues, courses, modules, requests] = await Promise.all([
            dbGet(TABLES.users),
            dbGet(TABLES.venues),
            dbGet(TABLES.courses, { course_type: 'course' }),
            dbGet(TABLES.courses, { course_type: 'module' }),
            dbGet(TABLES.account_requests)
        ]);

        document.getElementById('adminStats').innerHTML = `
            <div class="stat-card"><h3>${users.length}</h3><p>Users</p></div>
            <div class="stat-card"><h3>${venues.length}</h3><p>Venues</p></div>
            <div class="stat-card"><h3>${courses.length}</h3><p>Courses</p></div>
            <div class="stat-card"><h3>${modules.length}</h3><p>Modules</p></div>
            <div class="stat-card"><h3>${requests.length}</h3><p>Requests</p></div>
        `;
    } catch (error) {
        showToast('Error loading dashboard: ' + error.message, 'error');
    }
}

// Load Student Dashboard
async function loadStudentDashboard() {
    try {
        const [attendance, permissions, courses] = await Promise.all([
            dbGet(TABLES.attendance, { student_email: currentUser.email }),
            dbGet(TABLES.permissions, { student_email: currentUser.email }),
            dbGet(TABLES.courses)
        ]);

        const present = attendance.filter(r => r.status === 'present').length;
        const absent = attendance.filter(r => r.status === 'absent').length;
        const permCount = permissions.filter(p => p.type !== 'notification').length;

        document.getElementById('presentCount').textContent = present;
        document.getElementById('absentCount').textContent = absent || 0;
        document.getElementById('permissionCount').textContent = permCount;

        // Show courses
        const userCourses = currentUser.selected_courses || [];
        const container = document.getElementById('studentCoursesList');

        if (userCourses.length) {
            const enrolled = courses.filter(c => userCourses.includes(c.id));
            if (enrolled.length) {
                let html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;">';
                enrolled.forEach(c => {
                    const cAtt = attendance.filter(r => r.course_name === c.name);
                    const cPresent = cAtt.filter(r => r.status === 'present').length;
                    html += `
                        <div class="card" style="margin:0;padding:12px;">
                            <strong>${c.name}</strong>
                            <div class="text-muted" style="font-size:0.85rem;">${c.code}</div>
                            <div style="font-size:0.85rem;">${cPresent} present</div>
                        </div>
                    `;
                });
                html += '</div>';
                container.innerHTML = html;
            } else {
                container.innerHTML = '<p class="text-muted">No courses enrolled</p>';
            }
        } else {
            container.innerHTML = '<p class="text-muted">No courses registered</p>';
        }
    } catch (error) {
        showToast('Error loading dashboard: ' + error.message, 'error');
    }
}

// Load All Data
async function loadAllData() {
    if (!currentUser) return;

    try {
        await loadUsers();
        await loadVenues();
        await loadCourses();
        await loadModules();
        await loadAccountRequests();
        await loadPermissions();
        await loadAnnouncements();
        await loadReportSessions();
        await populateVenues();
        await populateCoursesModules();

        if (currentUser.role === 'student') {
            await loadAttendanceHistory();
            await loadRegisteredCourses();
            await loadStudentAnnouncements();
            await loadNotifications();
        }
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

// Export Users
document.getElementById('exportReportBtn')?.addEventListener('click', async function() {
    try {
        const users = await dbGet(TABLES.users);
        let csv = 'Name,Email,Role,Reg Number,Phone,Status\n';
        users.forEach(u => {
            csv += `${u.name},${u.email},${u.role},${u.reg_number || ''},${u.phone || ''},${u.status || 'active'}\n`;
        });
        downloadFile(csv, 'users_export.csv');
        showToast('Users exported successfully!');
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
});
