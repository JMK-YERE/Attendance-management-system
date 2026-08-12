// ============================================================
// PERMISSION MANAGEMENT
// ============================================================

// Load Permission Requests
async function loadPermissions() {
    try {
        const requests = await dbGet(TABLES.permissions);
        const container = document.getElementById('permissionRequestsList');

        const pending = requests.filter(r => r.status === 'pending' && r.type !== 'notification');
        const approved = requests.filter(r => r.status === 'approved' && r.type !== 'notification');
        const rejected = requests.filter(r => r.status === 'rejected' && r.type !== 'notification');

        if (!requests.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-clipboard-list fa-3x" style="color:var(--gray);margin-bottom:12px;"></i>
                    <p class="text-muted">No permission requests</p>
                </div>
            `;
            return;
        }

        let html = '';

        // Pending
        if (pending.length) {
            html += `<h4 style="margin:12px 0 8px;">Pending (${pending.length})</h4>`;
            pending.forEach(r => {
                html += `
                    <div class="card" style="margin-bottom:10px;border-left:4px solid var(--warning);">
                        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                            <div>
                                <strong>${r.student_name}</strong>
                                <span class="badge badge-warning">${r.type}</span>
                            </div>
                            <span class="badge badge-warning">Pending</span>
                        </div>
                        <p style="margin:6px 0;"><strong>Reason:</strong> ${r.reason}</p>
                        <div style="font-size:0.85rem;color:var(--gray);">
                            ${formatDate(r.created_at)} • Reg: ${r.reg_number || 'N/A'}
                        </div>
                        ${r.evidence_url ? `<a href="${r.evidence_url}" target="_blank" class="btn btn-outline btn-sm">View Evidence</a>` : ''}
                        <div style="display:flex;gap:8px;margin-top:8px;">
                            <button class="btn btn-success btn-sm" onclick="approvePermission('${r.id}')"><i class="fas fa-check"></i> Approve</button>
                            <button class="btn btn-danger btn-sm" onclick="rejectPermission('${r.id}')"><i class="fas fa-times"></i> Reject</button>
                        </div>
                    </div>
                `;
            });
        }

        // Approved
        if (approved.length) {
            html += `<h4 style="margin:12px 0 8px;">Approved (${approved.length})</h4>`;
            approved.forEach(r => {
                html += `
                    <div class="card" style="margin-bottom:10px;border-left:4px solid var(--success);">
                        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                            <div>
                                <strong>${r.student_name}</strong>
                                <span class="badge badge-warning">${r.type}</span>
                            </div>
                            <span class="badge badge-success">Approved</span>
                        </div>
                        <p style="margin:6px 0;"><strong>Reason:</strong> ${r.reason}</p>
                        <div style="font-size:0.85rem;color:var(--gray);">
                            ${formatDate(r.created_at)} • Reviewed: ${formatDate(r.reviewed_at)}
                        </div>
                        ${r.admin_notes ? `<p style="font-size:0.85rem;color:var(--gray);"><strong>Notes:</strong> ${r.admin_notes}</p>` : ''}
                    </div>
                `;
            });
        }

        // Rejected
        if (rejected.length) {
            html += `<h4 style="margin:12px 0 8px;">Rejected (${rejected.length})</h4>`;
            rejected.forEach(r => {
                html += `
                    <div class="card" style="margin-bottom:10px;border-left:4px solid var(--danger);">
                        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                            <div>
                                <strong>${r.student_name}</strong>
                                <span class="badge badge-warning">${r.type}</span>
                            </div>
                            <span class="badge badge-danger">Rejected</span>
                        </div>
                        <p style="margin:6px 0;"><strong>Reason:</strong> ${r.reason}</p>
                        <div style="font-size:0.85rem;color:var(--gray);">
                            ${formatDate(r.created_at)} • Reviewed: ${formatDate(r.reviewed_at)}
                        </div>
                        ${r.admin_notes ? `<p style="font-size:0.85rem;color:var(--gray);"><strong>Notes:</strong> ${r.admin_notes}</p>` : ''}
                    </div>
                `;
            });
        }

        container.innerHTML = html || '<p class="text-muted">No permission requests</p>';

        // Update badge
        const badge = document.getElementById('permissionBadge');
        if (pending.length > 0) {
            badge.textContent = pending.length;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }

    } catch (error) {
        showToast('Error loading permissions: ' + error.message, 'error');
    }
}

// Approve Permission
async function approvePermission(id) {
    try {
        const request = await dbGetById(TABLES.permissions, id);
        await dbUpdate(TABLES.permissions, id, {
            status: 'approved',
            reviewed_by: currentUser?.name || 'Admin',
            reviewed_at: new Date().toISOString()
        });

        // Send notification
        await dbInsert(TABLES.permissions, {
            student_name: request.student_name,
            student_email: request.student_email,
            reg_number: request.reg_number,
            type: 'notification',
            reason: `Your permission request (${request.type}) has been approved.`,
            status: 'unread'
        });

        showToast('Permission approved!', 'success');
        loadPermissions();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Reject Permission
async function rejectPermission(id) {
    const reason = prompt('Reason for rejection (optional):');
    if (reason === null) return;

    try {
        const request = await dbGetById(TABLES.permissions, id);
        await dbUpdate(TABLES.permissions, id, {
            status: 'rejected',
            reviewed_by: currentUser?.name || 'Admin',
            reviewed_at: new Date().toISOString(),
            admin_notes: reason || 'No reason provided'
        });

        // Send notification
        await dbInsert(TABLES.permissions, {
            student_name: request.student_name,
            student_email: request.student_email,
            reg_number: request.reg_number,
            type: 'notification',
            reason: `Your permission request (${request.type}) has been rejected. ${reason ? 'Reason: ' + reason : ''}`,
            status: 'unread'
        });

        showToast('Permission rejected', 'info');
        loadPermissions();
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Student Permission Request
async function handlePermissionRequest(e) {
    e.preventDefault();

    const type = document.getElementById('permissionType').value;
    const reason = document.getElementById('permissionReason').value.trim();
    const file = document.getElementById('evidenceFile').files[0];

    if (!type || !reason) {
        showToast('Fill all required fields', 'error');
        return;
    }

    try {
        let evidence_url = null;
        if (file) {
            evidence_url = await uploadFile(STORAGE.evidence, file, 'evidence/');
        }

        await dbInsert(TABLES.permissions, {
            student_name: currentUser.name,
            reg_number: currentUser.reg_number,
            student_email: currentUser.email,
            type: type,
            reason: reason,
            evidence_url: evidence_url,
            status: 'pending'
        });

        showToast('Permission request submitted!', 'success');
        document.getElementById('permissionRequestForm').reset();

        if (currentUser.role === 'student') {
            loadStudentDashboard();
        }

    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Load Notifications
async function loadNotifications() {
    try {
        const notifications = await dbGet(TABLES.permissions, {
            student_email: currentUser.email,
            type: 'notification'
        });

        const container = document.getElementById('notificationsList');

        if (!notifications.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-bell fa-3x" style="color:var(--gray);margin-bottom:12px;"></i>
                    <p class="text-muted">No notifications</p>
                </div>
            `;
            return;
        }

        let html = '';
        notifications.forEach(n => {
            const isUnread = n.status !== 'read';
            html += `
                <div class="card" style="${isUnread ? 'border-left:4px solid var(--primary);' : ''}" onclick="markNotificationRead('${n.id}')" style="cursor:pointer;">
                    <div style="display:flex;justify-content:space-between;align-items:start;">
                        <p style="margin:0;">${n.reason}</p>
                        ${isUnread ? '<span class="badge badge-info">New</span>' : ''}
                    </div>
                    <div style="font-size:0.85rem;color:var(--gray);margin-top:4px;">
                        ${formatDate(n.created_at)}
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;

        // Update badge
        const unread = notifications.filter(n => n.status !== 'read').length;
        const badge = document.getElementById('notificationBadge');
        if (unread > 0) {
            badge.textContent = unread;
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
        }

    } catch (error) {
        showToast('Error loading notifications: ' + error.message, 'error');
    }
}

// Mark Notification as Read
async function markNotificationRead(id) {
    try {
        await dbUpdate(TABLES.permissions, id, { status: 'read' });
        loadNotifications();
    } catch (error) {
        console.error('Error marking notification as read:', error);
    }
}

// ============================================================
// EVENT BINDINGS
// ============================================================

document.getElementById('permissionRequestForm')?.addEventListener('submit', handlePermissionRequest);
