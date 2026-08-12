// ============================================================
// UTILITY FUNCTIONS
// ============================================================

// Toast Notifications
function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.className = `toast toast-${type}`;
    div.textContent = message;
    document.body.appendChild(div);

    setTimeout(() => {
        div.style.opacity = '0';
        div.style.transform = 'translateX(50px)';
        setTimeout(() => div.remove(), 400);
    }, 4000);
}

// Distance Calculation (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3;
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) ** 2 +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
}

// Generate Password from Name
function generatePassword(name) {
    const parts = name.trim().split(' ');
    const last = parts[parts.length - 1] || 'USER';
    return last.toUpperCase();
}

// Validate Registration Number
function validateRegNumber(reg) {
    return /^T\d{2}-\d{2}-\d{5}$/.test(reg);
}

// Generate Random Code
function generateCode(length = 6) {
    return Math.floor(Math.random() * Math.pow(10, length))
        .toString()
        .padStart(length, '0');
}

// Copy to Clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard!');
    } catch {
        const input = document.createElement('input');
        input.value = text;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
        showToast('Copied to clipboard!');
    }
}

// Get Current Location
function getCurrentLocation() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) {
            resolve({ latitude: -6.1729, longitude: 35.7390, accuracy: 1000 });
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                resolve({
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    accuracy: pos.coords.accuracy
                });
            },
            () => {
                resolve({ latitude: -6.1729, longitude: 35.7390, accuracy: 1000 });
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    });
}

// Format Date
function formatDate(date) {
    return new Date(date).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Check Password Strength
function checkPasswordStrength(password) {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;
    return score;
}

// Debounce
function debounce(func, wait = 300) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

// Download File
function downloadFile(content, filename, type = 'text/csv') {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// Show/Hide Modal
function showModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'flex';
}

function hideModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'none';
}

// Close modal on outside click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        e.target.style.display = 'none';
    }
});

// Close modal on close button
document.querySelectorAll('.close').forEach(el => {
    el.addEventListener('click', () => {
        const modal = el.closest('.modal');
        if (modal) modal.style.display = 'none';
    });
});

// ============================================================
// DATABASE HELPERS
// ============================================================

async function dbGet(table, filter = {}, order = {}) {
    let query = supabase.from(table).select('*');

    // Apply filters
    for (const [key, value] of Object.entries(filter)) {
        if (value !== undefined && value !== null && value !== '') {
            query = query.eq(key, value);
        }
    }

    // Apply ordering
    if (order.column) {
        query = query.order(order.column, { ascending: order.ascending !== false });
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
}

async function dbGetById(table, id) {
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('id', id)
        .single();

    if (error) throw error;
    return data;
}

async function dbInsert(table, data) {
    const { data: result, error } = await supabase
        .from(table)
        .insert(data)
        .select();

    if (error) throw error;
    return result;
}

async function dbUpdate(table, id, data) {
    const { data: result, error } = await supabase
        .from(table)
        .update(data)
        .eq('id', id)
        .select();

    if (error) throw error;
    return result;
}

async function dbDelete(table, id) {
    const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id);

    if (error) throw error;
    return true;
}

async function dbUpsert(table, data) {
    const { data: result, error } = await supabase
        .from(table)
        .upsert(data)
        .select();

    if (error) throw error;
    return result;
}

// File Upload
async function uploadFile(bucket, file, path = '') {
    const fileName = `${path}${Date.now()}_${file.name}`;
    const { error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file);

    if (error) throw error;

    const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(fileName);

    return data.publicUrl;
}
