// ============================================================
// SUPABASE CONFIGURATION
// ============================================================

const SUPABASE_CONFIG = {
    url: 'https://rbkxejnrdmcekaotbmer.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJia3hlam5yZG1jZWthb3RibWVyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ5NTExNDksImV4cCI6MjA5MDUyNzE0OX0.YP0qyD4Mj8ewt8VFZvh8fxRbKn67vhpo7gP_zVLLOXQ'
};

const supabase = window.supabase.createClient(
    SUPABASE_CONFIG.url,
    SUPABASE_CONFIG.anonKey
);

// ============================================================
// DATABASE TABLES
// ============================================================
const TABLES = {
    users: 'users',
    venues: 'venues',
    courses: 'courses',
    sessions: 'sessions',
    attendance: 'attendance',
    permissions: 'permissions',
    announcements: 'announcements',
    account_requests: 'account_requests'
};

// ============================================================
// STORAGE BUCKETS
// ============================================================
const STORAGE = {
    announcements: 'announcements',
    evidence: 'evidence',
    profiles: 'profiles'
};
