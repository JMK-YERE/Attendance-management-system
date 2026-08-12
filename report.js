// ============================================================
// REPORTS
// ============================================================

let reportData = null;

// Load Report Sessions
async function loadReportSessions() {
    try {
        const sessions = await dbGet(TABLES.sessions);
        const select = document.getElementById('reportSession');

        select.innerHTML = '<option value="">Select Session</option>';

        sessions.forEach(s => {
            const date = new Date(s.created_at).toLocaleDateString();
            const name = s.course_name || s.module_name || 'Session';
            select.innerHTML += `
                <option value="${s.code}">${s.code} - ${name} (${date})</option>
            `;
        });
    } catch (error) {
        console.error('Error loading sessions:', error);
    }
}

// Load Report
async function loadReport() {
    const code = document.getElementById('reportSession').value;

    if (!code) {
        showToast('Select a session first', 'error');
        return;
    }

    try {
        const sessions = await dbGet(TABLES.sessions, { code });
        if (!sessions.length) {
            showToast('Session not found', 'error');
            return;
        }
        const session = sessions[0];

        const [attendance, students] = await Promise.all([
            dbGet(TABLES.attendance, { session_code: code }),
            dbGet(TABLES.users, { role: 'student' })
        ]);

        const present = attendance.filter(r => r.status === 'present');
        const absent = students.filter(s =>
            !attendance.some(a => a.student_email === s.email)
        );

        reportData = { session, present, absent, total: students.length };

        // Show report content
        document.getElementById('reportContent').classList.remove('hidden');

        // Summary
        document.getElementById('reportSummary').innerHTML = `
            <div class="stat-card"><h3>${students.length}</h3><p>Total Students</p></div>
            <div class="stat-card present"><h3>${present.length}</h3><p>Present</p></div>
            <div class="stat-card absent"><h3>${absent.length}</h3><p>Absent</p></div>
            <div class="stat-card"><h3>${students.length ? Math.round(present.length/students.length*100) : 0}%</h3><p>Attendance Rate</p></div>
        `;

        // Breakdown
        let html = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px;">
                <div class="card">
                    <h4>Present Students (${present.length})</h4>
                    ${present.length ? present.map(a =>
                        `<div style="padding:4px 0;border-bottom:1px solid #eee;">${a.student_name} (${a.reg_number || 'N/A'})</div>`
                    ).join('') : '<p class="text-muted">No students present</p>'}
                </div>
                <div class="card">
                    <h4>Absent Students (${absent.length})</h4>
                    ${absent.length ? absent.map(s =>
                        `<div style="padding:4px 0;border-bottom:1px solid #eee;">${s.name} (${s.reg_number || 'N/A'})</div>`
                    ).join('') : '<p class="text-muted">All students present</p>'}
                </div>
            </div>
        `;

        document.getElementById('reportBreakdown').innerHTML = html;
        showToast('Report loaded successfully!', 'success');

    } catch (error) {
        showToast('Error loading report: ' + error.message, 'error');
    }
}

// Download CSV
function downloadCSV() {
    if (!reportData) {
        showToast('Load a report first', 'error');
        return;
    }

    const { session, present, absent, total } = reportData;

    let csv = `Attendance Report\n`;
    csv += `Session: ${session.code}\n`;
    csv += `Venue: ${session.venue_name}\n`;
    csv += `Date: ${new Date(session.created_at).toLocaleDateString()}\n`;
    csv += `Total Students: ${total}\n`;
    csv += `Present: ${present.length}\n`;
    csv += `Absent: ${absent.length}\n`;
    csv += `Rate: ${total ? Math.round(present.length/total*100) : 0}%\n\n`;
    csv += 'Status,Name,Registration Number\n';

    present.forEach(a => {
        csv += `Present,${a.student_name},${a.reg_number || ''}\n`;
    });

    absent.forEach(s => {
        csv += `Absent,${s.name},${s.reg_number || ''}\n`;
    });

    downloadFile(csv, `attendance_${session.code}_${new Date().toISOString().split('T')[0]}.csv`);
    showToast('CSV downloaded!', 'success');
}

// Download PDF
function downloadPDF() {
    if (!reportData) {
        showToast('Load a report first', 'error');
        return;
    }

    const { session, present, absent, total } = reportData;

    const win = window.open('', '_blank');
    if (!win) {
        showToast('Please allow popups', 'error');
        return;
    }

    win.document.write(`
        <html>
        <head>
            <title>Attendance Report</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 30px; line-height: 1.6; }
                h1 { color: #1a73e8; border-bottom: 2px solid #1a73e8; padding-bottom: 8px; }
                .header { margin-bottom: 20px; }
                .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 15px 0; }
                .summary-card { background: #f5f5f5; padding: 12px; border-radius: 8px; text-align: center; }
                .summary-card h3 { margin: 0; font-size: 1.8rem; }
                table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background: #f5f5f5; }
                .section { margin-top: 20px; }
                .footer { margin-top: 30px; text-align: center; color: #666; font-size: 0.85rem; border-top: 1px solid #ddd; padding-top: 10px; }
            </style>
        </head>
        <body>
            <h1>Attendance Report</h1>

            <div class="header">
                <p><strong>Session:</strong> ${session.code}</p>
                <p><strong>Venue:</strong> ${session.venue_name}</p>
                <p><strong>Date:</strong> ${new Date(session.created_at).toLocaleString()}</p>
                <p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
            </div>

            <div class="summary">
                <div class="summary-card"><h3>${total}</h3><p>Total</p></div>
                <div class="summary-card" style="border-left:4px solid #0f9d58;"><h3>${present.length}</h3><p>Present</p></div>
                <div class="summary-card" style="border-left:4px solid #d93025;"><h3>${absent.length}</h3><p>Absent</p></div>
                <div class="summary-card" style="border-left:4px solid #1a73e8;"><h3>${total ? Math.round(present.length/total*100) : 0}%</h3><p>Rate</p></div>
            </div>

            <div class="section">
                <h2>Present Students (${present.length})</h2>
                <table>
                    <thead><tr><th>Name</th><th>Registration Number</th></tr></thead>
                    <tbody>
                        ${present.map(a => `<tr><td>${a.student_name}</td><td>${a.reg_number || 'N/A'}</td></tr>`).join('')}
                        ${!present.length ? '<tr><td colspan="2" style="text-align:center;">No students present</td></tr>' : ''}
                    </tbody>
                </table>
            </div>

            <div class="section">
                <h2>Absent Students (${absent.length})</h2>
                <table>
                    <thead><tr><th>Name</th><th>Registration Number</th></tr></thead>
                    <tbody>
                        ${absent.map(s => `<tr><td>${s.name}</td><td>${s.reg_number || 'N/A'}</td></tr>`).join('')}
                        ${!absent.length ? '<tr><td colspan="2" style="text-align:center;">No absent students</td></tr>' : ''}
                    </tbody>
                </table>
            </div>

            <div class="footer">
                <p>Generated by UDOM Attendance System</p>
                <p>© ${new Date().getFullYear()} The University of Dodoma</p>
            </div>

            <script>
                window.onload = function() {
                    window.print();
                    setTimeout(window.close, 1000);
                }
            <\/script>
        </body>
        </html>
    `);

    win.document.close();
    showToast('PDF generated!', 'success');
}

// ============================================================
// ACCOUNT REQUESTS
// ============================================================

async function loadAccountRequests() {
    try {
        const requests = await dbGet(TABLES.account_requests);
        const container = document.getElementById('requestList');

        if (!requests.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-user-plus fa-3x" style="color:var(--gray);margin-bottom:12px;"></i>
                    <p class="text-muted">No pending account requests</p>
                </div>
            `;
            return;
        }

        let html = `
            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Reg Number</th>
                            <th>Phone</th>
                            <th>Year</th>
                            <th>Program</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        requests.forEach(r => {
            html += `
                <tr>
                    <td><strong>${r.full_name}</strong></td>
                    <td>${r.email}</td>
                    <td><span class="badge badge-info">${r.reg_number}</span></td>
                    <td>${r.phone}</td>
                    <td>Year ${r.study_year}</td>
                    <td>${r.program_type}</td>
                    <td>
                        <button class="btn btn-success btn-sm" onclick="approveAccount('${r.id}')">
                            <i class="fas fa-check"></i> Approve
                        </button>
                    </td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        container.innerHTML = html;
    } catch (error) {
        showToast('Error loading requests: ' + error.message, 'error');
    }
}

// Approve Account
async function approveAccount(id) {
    try {
        const requests = await dbGet(TABLES.account_requests, { id });
        if (!requests.length) {
            showToast('Request not found', 'error');
            return;
        }

        const req = requests[0];
        const password = generatePassword(req.full_name);

        const userData = {
            name: req.full_name,
            email: req.email,
            password: password,
            role: 'student',
            reg_number: req.reg_number,
            phone: req.phone,
            study_year: req.study_year,
            program_type: req.program_type,
            selected_courses: req.selected_courses || [],
            status: 'active'
        };

        await dbInsert(TABLES.users, userData);
        await dbDelete(TABLES.account_requests, id);

        showToast(`Account approved! Login: ${req.email}, Password: ${password}`, 'success');
        loadAccountRequests();
        loadUsers();
        if (currentUser.role === 'admin') loadAdminDashboard();
    } catch (error) {
        showToast('Error approving account: ' + error.message, 'error');
    }
}

// ============================================================
// LOAD REGISTERED COURSES (Student)
// ============================================================

async function loadRegisteredCourses() {
    try {
        const container = document.getElementById('registeredCoursesContainer');
        const courses = await dbGet(TABLES.courses);
        const userCourses = currentUser.selected_courses || [];

        if (!userCourses.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-book-open fa-3x" style="color:var(--gray);margin-bottom:12px;"></i>
                    <p class="text-muted">You have no registered courses</p>
                </div>
            `;
            return;
        }

        const enrolled = courses.filter(c => userCourses.includes(c.id));

        if (!enrolled.length) {
            container.innerHTML = '<p class="text-muted">No courses found</p>';
            return;
        }

        let html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;">';
        enrolled.forEach(c => {
            html += `
                <div class="card" style="margin:0;">
                    <div style="display:flex;justify-content:space-between;align-items:start;">
                        <div>
                            <strong>${c.name}</strong>
                            <div style="font-size:0.85rem;color:var(--gray);">${c.code}</div>
                        </div>
                        <span class="badge badge-info">${c.credits} CR</span>
                    </div>
                    <div style="font-size:0.85rem;margin:6px 0;">
                        <i class="fas fa-user-tie"></i> ${c.instructor}
                    </div>
                    <div style="font-size:0.85rem;color:var(--gray);">
                        Year ${c.study_year} • Semester ${c.semester}
                    </div>
                </div>
            `;
        });
        html += '</div>';
        container.innerHTML = html;
    } catch (error) {
        showToast('Error loading courses: ' + error.message, 'error');
    }
}

// ============================================================
// EVENT BINDINGS
// ============================================================

document.getElementById('loadReportBtn')?.addEventListener('click', loadReport);
document.getElementById('downloadCSVBtn')?.addEventListener('click', downloadCSV);
document.getElementById('downloadPDFBtn')?.addEventListener('click', downloadPDF);
