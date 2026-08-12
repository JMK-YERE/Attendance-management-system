// ============================================================
// ATTENDANCE MANAGEMENT
// ============================================================

let gpsLocation = null;

// Update GPS Status
async function updateGpsStatus() {
    const statusEl = document.getElementById('studentGpsText');
    const statusContainer = document.getElementById('studentGpsStatus');

    try {
        gpsLocation = await getCurrentLocation();
        statusEl.textContent = `GPS: Ready (${gpsLocation.latitude.toFixed(6)}, ${gpsLocation.longitude.toFixed(6)})`;
        statusContainer.className = 'gps-status success';
    } catch {
        statusEl.textContent = 'GPS: Using default location';
        statusContainer.className = 'gps-status error';
        gpsLocation = { latitude: -6.1729, longitude: 35.7390 };
    }
}

// Mark Attendance
async function handleMarkAttendance(e) {
    e.preventDefault();

    const code = document.getElementById('attendanceCode').value.trim();
    const resultDiv = document.getElementById('attendanceResult');

    if (!code || code.length !== 6) {
        showToast('Enter a valid 6-digit code', 'error');
        return;
    }

    resultDiv.innerHTML = `
        <div class="gps-status pending">
            <i class="fas fa-spinner fa-spin"></i>
            <span>Verifying session...</span>
        </div>
    `;

    try {
        // Get session
        const sessions = await dbGet(TABLES.sessions);
        const session = sessions.find(s =>
            s.code === code &&
            s.is_active === true &&
            new Date(s.expires_at) > new Date()
        );

        if (!session) {
            resultDiv.innerHTML = `
                <div class="gps-status error">
                    <i class="fas fa-times-circle"></i>
                    <span>Invalid or expired session code</span>
                </div>
            `;
            return;
        }

        // Get venue
        const venues = await dbGet(TABLES.venues, { id: session.venue_id });
        if (!venues.length) {
            resultDiv.innerHTML = `
                <div class="gps-status error">
                    <i class="fas fa-times-circle"></i>
                    <span>Venue not found</span>
                </div>
            `;
            return;
        }

        const venue = venues[0];

        // Get student location
        resultDiv.innerHTML = `
            <div class="gps-status pending">
                <i class="fas fa-spinner fa-spin"></i>
                <span>Getting your location...</span>
            </div>
        `;

        let studentLoc;
        try {
            studentLoc = await getCurrentLocation();
        } catch {
            studentLoc = { latitude: -6.1729, longitude: 35.7390 };
        }

        // Calculate distance
        const distance = calculateDistance(
            studentLoc.latitude,
            studentLoc.longitude,
            venue.latitude,
            venue.longitude
        );

        const range = venue.range || 100;

        if (distance > range) {
            resultDiv.innerHTML = `
                <div class="gps-status error">
                    <i class="fas fa-times-circle"></i>
                    <span>Too far! You are ${Math.round(distance)}m away (max ${range}m)</span>
                </div>
            `;
            return;
        }

        // Check if already marked
        const existing = await dbGet(TABLES.attendance, {
            student_email: currentUser.email,
            session_code: code
        });

        if (existing.length) {
            resultDiv.innerHTML = `
                <div class="gps-status warning">
                    <i class="fas fa-exclamation-triangle"></i>
                    <span>You have already marked attendance for this session</span>
                </div>
            `;
            return;
        }

        // Mark attendance
        await dbInsert(TABLES.attendance, {
            student_id: currentUser.id,
            student_name: currentUser.name,
            reg_number: currentUser.reg_number,
            student_email: currentUser.email,
            session_code: code,
            session_id: session.id,
            venue_id: venue.id,
            venue_name: venue.name,
            course_name: session.course_name,
            module_name: session.module_name,
            status: 'present',
            distance_meters: Math.round(distance),
            marked_at: new Date().toISOString()
        });

        resultDiv.innerHTML = `
            <div class="gps-status success">
                <i class="fas fa-check-circle"></i>
                <div>
                    <strong>✅ Attendance marked successfully!</strong>
                    <div style="font-size:0.85rem;margin-top:4px;">
                        ${session.course_name || session.module_name || 'Session'} at ${venue.name}
                        <br>Distance: ${Math.round(distance)}m (within ${range}m)
                        <br>Time: ${new Date().toLocaleString()}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('attendanceCode').value = '';

        // Send WhatsApp confirmation
        const msg = `✅ Attendance Confirmed!\n\nStudent: ${currentUser.name}\nSession: ${code}\nVenue: ${venue.name}\nDistance: ${Math.round(distance)}m\nTime: ${new Date().toLocaleString()}\n\n- UDOM Attendance System`;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');

        showToast('Attendance marked successfully!', 'success');

    } catch (error) {
        resultDiv.innerHTML = `
            <div class="gps-status error">
                <i class="fas fa-times-circle"></i>
                <span>Error: ${error.message}</span>
            </div>
        `;
        showToast('Error: ' + error.message, 'error');
    }
}

// Load Attendance History
async function loadAttendanceHistory() {
    try {
        const records = await dbGet(TABLES.attendance, { student_email: currentUser.email });
        const container = document.getElementById('attendanceHistoryList');

        if (!records.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-history fa-3x" style="color:var(--gray);margin-bottom:12px;"></i>
                    <p class="text-muted">No attendance records found</p>
                </div>
            `;
            return;
        }

        let html = `
            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Date & Time</th>
                            <th>Session</th>
                            <th>Course/Module</th>
                            <th>Venue</th>
                            <th>Distance</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        records.forEach(r => {
            html += `
                <tr>
                    <td>${formatDate(r.marked_at)}</td>
                    <td><span class="badge badge-info">${r.session_code}</span></td>
                    <td>${r.course_name || r.module_name || '-'}</td>
                    <td>${r.venue_name}</td>
                    <td>${r.distance_meters || 0}m</td>
                    <td><span class="badge badge-success">${r.status}</span></td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        container.innerHTML = html;
    } catch (error) {
        showToast('Error loading history: ' + error.message, 'error');
    }
}

// ============================================================
// START SESSION
// ============================================================

async function handleStartSession(e) {
    e.preventDefault();

    const type = document.getElementById('sessionType').value;
    const venueId = document.getElementById('sessionVenue').value;
    const expiry = parseInt(document.getElementById('sessionExpiry').value) || 30;

   
