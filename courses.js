// ============================================================
// COURSE MANAGEMENT
// ============================================================

// Load Courses
async function loadCourses() {
    try {
        const courses = await dbGet(TABLES.courses, { course_type: 'course' });
        const container = document.getElementById('coursesList');

        if (!courses.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-book fa-3x" style="color:var(--primary);margin-bottom:12px;"></i>
                    <p class="text-muted">No courses available</p>
                    <button class="btn btn-primary btn-sm" onclick="showModal('courseModal')">
                        <i class="fas fa-plus"></i> Add Course
                    </button>
                </div>
            `;
            return;
        }

        let html = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;">';
        courses.forEach(c => {
            html += `
                <div class="card" style="margin:0;">
                    <div style="display:flex;justify-content:space-between;align-items:start;">
                        <div>
                            <strong>${c.name}</strong>
                            <div style="font-size:0.85rem;color:var(--gray);">${c.code}</div>
                        </div>
                        <span class="badge badge-info">${c.credits} CR</span>
                    </div>
                    <div style="font-size:0.85rem;margin:8px 0;">
                        <i class="fas fa-user-tie"></i> ${c.instructor}
                    </div>
                    <div style="font-size:0.85rem;color:var(--gray);">
                        Year ${c.study_year} • Semester ${c.semester} • ${c.academic_year || ''}
                    </div>
                    ${c.description ? `<div style="font-size:0.85rem;margin-top:4px;color:var(--gray);">${c.description}</div>` : ''}
                    <div style="display:flex;gap:8px;margin-top:10px;">
                        <button class="btn btn-primary btn-sm" onclick="editCourse('${c.id}')"><i class="fas fa-edit"></i></button>
                        <button class="btn btn-danger btn-sm" onclick="deleteCourse('${c.id}')"><i class="fas fa-trash"></i></button>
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

// Add Course
async function handleAddCourse(e) {
    e.preventDefault();

    const data = {
        name: document.getElementById('courseName').value.trim(),
        code: document.getElementById('courseCode').value.trim(),
        instructor: document.getElementById('courseInstructor').value.trim(),
        credits: parseFloat(document.getElementById('courseCredits').value),
        study_year: parseInt(document.getElementById('courseYear').value),
        semester: parseInt(document.getElementById('courseSemester').value),
        academic_year: document.getElementById('courseAcademicYear').value.trim(),
        description: document.getElementById('courseDescription').value.trim(),
        course_type: 'course'
    };

    if (!data.name || !data.code || !data.instructor || !data.credits) {
        showToast('Fill all required fields', 'error');
        return;
    }

    try {
        await dbInsert(TABLES.courses, data);
        showToast('Course added successfully!', 'success');
        hideModal('courseModal');
        document.getElementById('courseForm').reset();
        loadCourses();
        populateCoursesModules();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Edit Course
async function editCourse(id) {
    try {
        const course = await dbGetById(TABLES.courses, id);
        if (!course) {
            showToast('Course not found', 'error');
            return;
        }

        document.getElementById('courseModalTitle').textContent = 'Edit Course';
        document.getElementById('courseName').value = course.name || '';
        document.getElementById('courseCode').value = course.code || '';
        document.getElementById('courseInstructor').value = course.instructor || '';
        document.getElementById('courseCredits').value = course.credits || '';
        document.getElementById('courseYear').value = course.study_year || 1;
        document.getElementById('courseSemester').value = course.semester || 1;
        document.getElementById('courseAcademicYear').value = course.academic_year || '';
        document.getElementById('courseDescription').value = course.description || '';

        document.getElementById('courseForm').onsubmit = async (e) => {
            e.preventDefault();
            const data = {
                name: document.getElementById('courseName').value.trim(),
                code: document.getElementById('courseCode').value.trim(),
                instructor: document.getElementById('courseInstructor').value.trim(),
                credits: parseFloat(document.getElementById('courseCredits').value),
                study_year: parseInt(document.getElementById('courseYear').value),
                semester: parseInt(document.getElementById('courseSemester').value),
                academic_year: document.getElementById('courseAcademicYear').value.trim(),
                description: document.getElementById('courseDescription').value.trim()
            };

            try {
                await dbUpdate(TABLES.courses, id, data);
                showToast('Course updated!', 'success');
                hideModal('courseModal');
                document.getElementById('courseForm').onsubmit = handleAddCourse;
                document.getElementById('courseModalTitle').textContent = 'Add Course';
                document.getElementById('courseForm').reset();
                loadCourses();
            } catch (error) {
                showToast('Error: ' + error.message, 'error');
            }
        };

        showModal('courseModal');
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Delete Course
async function deleteCourse(id) {
    if (!confirm('Are you sure you want to delete this course?')) return;

    try {
        await dbDelete(TABLES.courses, id);
        showToast('Course deleted!', 'success');
        loadCourses();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// ============================================================
// MODULE MANAGEMENT
// ============================================================

async function loadModules() {
    try {
        const modules = await dbGet(TABLES.courses, { course_type: 'module' });
        const container = document.getElementById('moduleList');

        if (!modules.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-cubes fa-3x" style="color:var(--primary);margin-bottom:12px;"></i>
                    <p class="text-muted">No modules available</p>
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
                            <th>Code</th>
                            <th>Instructor</th>
                            <th>Credits</th>
                            <th>Year</th>
                            <th>Academic Year</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        modules.forEach(m => {
            html += `
                <tr>
                    <td>${m.name}</td>
                    <td><span class="badge badge-info">${m.code}</span></td>
                    <td>${m.instructor}</td>
                    <td>${m.credits}</td>
                    <td>Year ${m.study_year}</td>
                    <td>${m.academic_year || '-'}</td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        container.innerHTML = html;
    } catch (error) {
        showToast('Error loading modules: ' + error.message, 'error');
    }
}

async function handleAddModule(e) {
    e.preventDefault();

    const data = {
        name: document.getElementById('moduleName').value.trim(),
        code: document.getElementById('moduleCode').value.trim(),
        instructor: document.getElementById('moduleInstructor').value.trim(),
        credits: parseFloat(document.getElementById('moduleCredits').value),
        study_year: parseInt(document.getElementById('moduleYear').value),
        academic_year: document.getElementById('moduleAcademicYear').value.trim(),
        course_type: 'module'
    };

    if (!data.name || !data.code || !data.instructor || !data.credits) {
        showToast('Fill all required fields', 'error');
        return;
    }

    try {
        await dbInsert(TABLES.courses, data);
        showToast('Module added!', 'success');
        hideModal('moduleModal');
        document.getElementById('moduleForm').reset();
        loadModules();
        populateCoursesModules();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Populate Course and Module selects
async function populateCoursesModules() {
    try {
        const [courses, modules] = await Promise.all([
            dbGet(TABLES.courses, { course_type: 'course' }),
            dbGet(TABLES.courses, { course_type: 'module' })
        ]);

        const courseSelect = document.getElementById('sessionCourse');
        if (courseSelect) {
            courseSelect.innerHTML = '<option value="">Select Course</option>';
            courses.forEach(c => {
                courseSelect.innerHTML += `<option value="${c.id}">${c.code} - ${c.name}</option>`;
            });
        }

        const moduleSelect = document.getElementById('sessionModule');
        if (moduleSelect) {
            moduleSelect.innerHTML = '<option value="">Select Module</option>';
            modules.forEach(m => {
                moduleSelect.innerHTML += `<option value="${m.id}">${m.code} - ${m.name}</option>`;
            });
        }

        // For registration courses
        const regSelect = document.getElementById('regCoursesList');
        if (regSelect) {
            const year = document.getElementById('regStudyYear')?.value;
            if (year) {
                const yearCourses = courses.filter(c => c.study_year == year);
                let html = '';
                yearCourses.forEach(c => {
                    html += `
                        <div class="item">
                            <input type="checkbox" id="reg_course_${c.id}" value="${c.id}">
                            <label for="reg_course_${c.id}">${c.code} - ${c.name}</label>
                        </div>
                    `;
                });
                regSelect.innerHTML = html || '<p class="text-muted">No courses for this year</p>';
            }
        }
    } catch (error) {
        console.error('Error populating courses/modules:', error);
    }
}

// ============================================================
// EVENT BINDINGS
// ============================================================

document.getElementById('addCourseBtn')?.addEventListener('click', () => {
    document.getElementById('courseModalTitle').textContent = 'Add Course';
    document.getElementById('courseForm').onsubmit = handleAddCourse;
    document.getElementById('courseForm').reset();
    showModal('courseModal');
});

document.getElementById('courseForm')?.addEventListener('submit', handleAddCourse);
document.getElementById('addModuleBtn')?.addEventListener('click', () => showModal('moduleModal'));
document.getElementById('moduleForm')?.addEventListener('submit', handleAddModule);

// Course registration for account request
document.getElementById('regStudyYear')?.addEventListener('change', populateCoursesModules);
document.getElementById('regProgramType')?.addEventListener('change', function() {
    const group = document.getElementById('regCoursesGroup');
    if (this.value === 'regular') {
        group.classList.remove('hidden');
        populateCoursesModules();
    } else {
        group.classList.add('hidden');
    }
});
