// ============================================================
// VENUE MANAGEMENT
// ============================================================

// Load Venues
async function loadVenues() {
    try {
        const venues = await dbGet(TABLES.venues);
        const container = document.getElementById('venueList');

        if (!venues.length) {
            container.innerHTML = `
                <div class="text-center" style="padding:30px;">
                    <i class="fas fa-map-marker-alt fa-3x" style="color:var(--primary);margin-bottom:12px;"></i>
                    <p class="text-muted">No venues created yet</p>
                    <button class="btn btn-primary btn-sm" onclick="showModal('createVenueModal')">
                        <i class="fas fa-plus"></i> Create Venue
                    </button>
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
                            <th>Location</th>
                            <th>Range</th>
                            <th>Description</th>
                            <th>Created</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        venues.forEach(v => {
            html += `
                <tr>
                    <td><strong>${v.name}</strong></td>
                    <td>
                        <span class="text-muted" style="font-size:0.8rem;">
                            ${v.latitude?.toFixed(6) || 'N/A'}, ${v.longitude?.toFixed(6) || 'N/A'}
                        </span>
                    </td>
                    <td><span class="badge badge-success">${v.range || 100}m</span></td>
                    <td>${v.description || '-'}</td>
                    <td>${formatDate(v.created_at)}</td>
                </tr>
            `;
        });

        html += '</tbody></table></div>';
        container.innerHTML = html;
    } catch (error) {
        showToast('Error loading venues: ' + error.message, 'error');
    }
}

// Create Venue
async function handleCreateVenue(e) {
    e.preventDefault();

    const name = document.getElementById('venueName').value.trim();
    const description = document.getElementById('venueDescription').value.trim();
    const range = parseInt(document.getElementById('venueRange').value) || 100;

    if (!name) {
        showToast('Venue name is required', 'error');
        return;
    }

    const statusEl = document.getElementById('venueGpsStatus');
    statusEl.textContent = 'Detecting GPS location...';
    statusEl.style.color = '#f4b400';

    try {
        const location = await getCurrentLocation();

        await dbInsert(TABLES.venues, {
            name,
            description,
            range,
            latitude: location.latitude,
            longitude: location.longitude,
            created_by: currentUser?.name || 'system'
        });

        showToast(`Venue "${name}" created with GPS location!`, 'success');
        hideModal('createVenueModal');
        document.getElementById('createVenueForm').reset();
        statusEl.textContent = 'GPS ready';
        statusEl.style.color = '#0f9d58';

        loadVenues();
        populateVenues();
    } catch (error) {
        statusEl.textContent = 'GPS error: ' + error.message;
        statusEl.style.color = '#d93025';
        showToast('Error: ' + error.message, 'error');
    }
}

// Populate Venues Select
async function populateVenues() {
    try {
        const venues = await dbGet(TABLES.venues);
        const selects = ['sessionVenue'];

        selects.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.innerHTML = '<option value="">Select Venue</option>';
            venues.forEach(v => {
                el.innerHTML += `<option value="${v.id}">${v.name} (${v.range || 100}m)</option>`;
            });
        });
    } catch (error) {
        console.error('Error populating venues:', error);
    }
}

// ============================================================
// EVENT BINDINGS
// ============================================================

document.getElementById('createVenueForm')?.addEventListener('submit', handleCreateVenue);
document.getElementById('createVenueBtn')?.addEventListener('click', async function() {
    const statusEl = document.getElementById('venueGpsStatus');
    statusEl.textContent = 'Detecting location...';
    statusEl.style.color = '#f4b400';

    try {
        const loc = await getCurrentLocation();
        statusEl.textContent = `📍 ${loc.latitude.toFixed(6)}, ${loc.longitude.toFixed(6)} (GPS ready)`;
        statusEl.style.color = '#0f9d58';
    } catch {
        statusEl.textContent = '⚠️ Using default location';
        statusEl.style.color = '#d93025';
    }

    showModal('createVenueModal');
});
