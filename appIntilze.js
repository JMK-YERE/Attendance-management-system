// ============================================================
// APPLICATION INITIALIZATION
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('UDOM Attendance System v2.0');
    console.log('Supabase URL:', SUPABASE_CONFIG.url);

    // ============================================================
    // BULK UPLOAD
    // ============================================================

    // Users Bulk Upload
    document.getElementById('bulkUploadArea')?.addEventListener('click', () => {
        document.getElementById('bulkFile').click();
    });

    document.getElementById('bulkFile')?.addEventListener('change', function() {
        const fileName = document.getElementById('bulkFileName');
        fileName.textContent = this.files[0] ? this.files[0].name : 'No file selected';
    });

    document.getElementById('bulkForm')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        const file = document.getElementById('bulkFile').files[0];

        if (!file) {
            showToast('Select a CSV file', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = async function(event) {
            const lines = event.target.result.split('\n');
            let success = 0, errors = 0;

            for (let i = 1; i < lines.length; i++) {
                const cols = lines[i].trim().split(',');
                if (cols.length < 3) continue;

                const [role, name, email, reg] = cols.map(s => s.trim());

                if (!role || !name || !email) { errors++; continue; }

                try {
                    const data = {
                        name,
                        email,
                        password: generatePassword(name),
                        role,
                        phone: '+255000000000',
                        status: 'active'
                    };

                    if (role === 'student' && reg) data.reg_number = reg;
                    if (role === 'student' && !reg) { errors++; continue; }

                    await dbInsert(TABLES.users, data);
                    success++;
                } catch (err) {
                    errors++;
                }
            }

            showToast(`${success} users added, ${errors} errors`, 'success');
            hideModal('bulkModal');
            loadUsers();
            if (currentUser?.role === 'admin') loadAdminDashboard();
        };

        reader.readAsText(file);
    });

    // Courses Bulk Upload
    document.getElementById('bulkCoursesArea')?.addEventListener('click', () => {
        document.getElementById('bulkCoursesFile').click();
    });

    document.getElementById('bulkCoursesFile')?.addEventListener('change', function() {
        const fileName = document.getElementById('bulkCoursesFileName');
        fileName.textContent = this.files[0] ? this.files[0].name : 'No file selected';
    });

    document.getElementById('bulkCoursesForm')?.addEventListener('submit', async function(e) {
        e.preventDefault();
        const file = document.getElementById('bulkCoursesFile').files[0];

        if (!file) {
            showToast('Select a CSV file', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = async function(event) {
            const lines = event.target.result.split('\n');
            let success = 0, errors = 0;

            for (let i = 1; i < lines.length; i++) {
                const cols = lines[i].trim().split(',');
                if (cols.length < 6) continue;

                const [name, code, instructor, credits, year, semester, academicYear] = cols.map(s => s.trim());

                if (!name || !code || !instructor || !credits) { errors++; continue; }

                try {
                    await dbInsert(TABLES.courses, {
                        name,
                        code,
                        instructor,
                        credits: parseFloat(credits),
                        study_year: parseInt(year) || 1,
                        semester: parseInt(semester) || 1,
                        academic_year: academicYear || '',
                        course_type: 'course'
                    });
                    success++;
                } catch (err) {
                    errors++;
                }
            }

            showToast(`${success} courses added, ${errors} errors`, 'success');
            hideModal('bulkCoursesModal');
            loadCourses();
        };

        reader.readAsText(file);
    });

    // ============================================================
    // ANNOUNCEMENTS
    // ============================================================

    document.getElementById('createAnnouncementBtn')?.addEventListener('click', () => {
        showModal('announcementModal');
    });

    document.getElementById('announcementForm')?.addEventListener('submit', async function(e) {
        e.preventDefault();

        const title = document.getElementById('announcementTitle').value.trim();
        const content = document.getElementById('announcementContent').value.trim();
        const type = document.getElementById('announcementType').value;
        const target = document.getElementById('announcementTarget').value;
        const file = document.getElementById('announcementFile').files[0];

        if (!title || !content) {
            showToast('Title and content are required', 'error');
            return;
        }

        try {
            let file_url = null;

            if (file) {
                file_url = await uploadFile(STORAGE.announcements, file, 'announcements/');
            }

            await dbInsert(TABLES.announcements, {
                title,
                content,
                type,
                target_audience: target,
                file_url,
                created_by: currentUser?.name || 'System'
            });

            showToast('Announcement published!', 'success');
            hideModal('announcementModal');
            document.getElementById('announcementForm').reset();
            loadAnnouncements();

        } catch (error) {
            showToast('Error: ' + error.message, 'error');
        }
    });

    // ============================================================
    // SETTINGS
    // ============================================================

    document.getElementById('settingsForm')?.addEventListener('submit', function(e) {
        e.preventDefault();

        const range = document.getElementById('venueRangeSetting').value;
        const timeout = document.getElementById('sessionTimeoutSetting').value;

        localStorage.setItem('venueRange', range);
        localStorage.setItem('sessionTimeout', timeout);

        showToast('Settings saved!', 'success');
    });

    // Load saved settings
    const savedRange = localStorage.getItem('venueRange');
    if (savedRange) {
        const el = document.getElementById('venueRangeSetting');
        if (el) el.value = savedRange;
    }

    const savedTimeout = localStorage.getItem('sessionTimeout');
    if (savedTimeout) {
        const el = document.getElementById('sessionTimeoutSetting');
        if (el) el.value = savedTimeout;
    }

    // ============================================================
    // TEMPLATE DOWNLOADS
    // ============================================================

    document.getElementById('downloadTemplateBtn')?.addEventListener('click', function() {
        const csv = 'role,full_name,email,reg_number\n' +
                    'student,John Doe,john@example.com,T24-03-16239\n' +
                    'instructor,Jane Smith,jane@example.com,\n' +
                    'admin,Admin User,admin@example.com,';
        downloadFile(csv, 'bulk_upload_template.csv');
    });

    document.getElementById('downloadCoursesTemplateBtn')?.addEventListener('click', function() {
        const csv = 'course_name,course_code,instructor,credits,study_year,semester,academic_year\n' +
                    'Introduction to Programming,CS101,Dr. Smith,3,1,1,2024/2025\n' +
                    'Database Systems,CS201,Prof. Johnson,4,2,1,2024/2025';
        downloadFile(csv, 'courses_template.csv');
    });

    // ============================================================
    // MODAL TRIGGERS
    // ============================================================

    document.getElementById('createUserBtn')?.addEventListener('click', () => showModal('createUserModal'));
    document.getElementById('bulkUploadBtn')?.addEventListener('click', () => showModal('bulkModal'));
    document.getElementById('bulkUploadCoursesBtn')?.addEventListener('click', () => showModal('bulkCoursesModal'));

    // ============================================================
    // MENU TOGGLE
    // ============================================================

    document.getElementById('menuToggle')?.addEventListener('click', function() {
        document.getElementById('sidebar').classList.toggle('active');
    });

    // Close sidebar on link click (mobile)
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => {
            if (window.innerWidth <= 768) {
                document.getElementById('sidebar').classList.remove('active');
            }
        });
    });

    console.log('Application initialized successfully!');
});

// ============================================================
// EXPOSE FUNCTIONS TO GLOBAL SCOPE
// ============================================================

window.showToast = showToast;
window.showModal = showModal;
window.hideModal = hideModal;
window.copyToClipboard = copyToClipboard;
window.calculateDistance = calculateDistance;
window.generatePassword = generatePassword;
window.validateRegNumber = validateRegNumber;
window.generateCode = generateCode;
window.formatDate = formatDate;
window.downloadFile = downloadFile;
window.dbGet = dbGet;
window.dbGetById = dbGetById;
window.dbInsert = dbInsert;
window.dbUpdate = dbUpdate;
window.dbDelete = dbDelete;
window.dbUpsert = dbUpsert;
window.uploadFile = uploadFile;
window.approvePermission = approvePermission;
window.rejectPermission = rejectPermission;
window.approveAccount = approveAccount;
window.editCourse = editCourse;
window.deleteCourse = deleteCourse;
window.copyCode = copyCode;
window.loadPermissions = loadPermissions;
window.loadUsers = loadUsers;
window.loadVenues = loadVenues;
window.loadCourses = loadCourses;
window.loadModules = loadModules;
window.loadAccountRequests = loadAccountRequests;
window.loadAnnouncements = loadAnnouncements;
window.loadReportSessions = loadReportSessions;
window.loadStudentDashboard = loadStudentDashboard;
window.loadAdminDashboard = loadAdminDashboard;
window.loadAttendanceHistory = loadAttendanceHistory;
window.loadRegisteredCourses = loadRegisteredCourses;
window.loadStudentAnnouncements = loadStudentAnnouncements;
window.loadNotifications = loadNotifications;
window.populateVenues = populateVenues;
window.populateCoursesModules = populateCoursesModules;
