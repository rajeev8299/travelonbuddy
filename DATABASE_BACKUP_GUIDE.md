# TRAVELONBUDDY — DATABASE BACKUP & DISASTER RECOVERY GUIDE

This guide provides step-by-step instructions for backing up, verifying, and recovering the TravelOnBuddy database in production and staging environments.

---

## 1. PRODUCTION BACKUP ARCHITECTURE (SUPABASE POSTGRESQL)

Because TravelOnBuddy runs on PostgreSQL (Supabase), production backups are handled through automated physical snapshots (WAL-G) alongside point-in-time logical exports via `pg_dump`.

### Strategy A: Automated Daily & Continuous Backups
* **Managed Snapshots:** Handled automatically by Supabase infrastructure.
* **Point-in-Time Recovery (PITR):** Enables restoring database state to any specific second in the preceding 7–30 days.

### Strategy B: Manual On-Demand Logical Backup via Supabase CLI
To generate an immediate, portable SQL backup:

```bash
# 1. Login to Supabase CLI
npx supabase login

# 2. Link your production project
npx supabase link --project-ref your-project-ref

# 3. Dump complete schema and roles
npx supabase db dump -f supabase_schema_backup_$(date +%Y%m%d).sql

# 4. Dump production data records only
npx supabase db dump --data-only -f supabase_data_backup_$(date +%Y%m%d).sql
```

### Strategy C: Native PostgreSQL `pg_dump`
If you have direct connection strings (`postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres`):

```bash
pg_dump -h db.your-ref.supabase.co -U postgres -d postgres -F c -b -v -f "tob_backup_$(date +%Y%m%d_%H%M%S).dump"
```

---

## 2. DISASTER RECOVERY & RESTORATION PROCEDURE

### Full Database Restoration Workflow:
1. **Quarantine / Maintenance Mode:**
   * If recovering from a critical security event or data corruption, temporarily disable writes by toggling the database to read-only in the Supabase Dashboard.
2. **Execute Schema Restoration:**
   ```bash
   psql -h db.your-ref.supabase.co -U postgres -d postgres -f supabase_schema_backup.sql
   ```
3. **Execute Data Restoration:**
   ```bash
   psql -h db.your-ref.supabase.co -U postgres -d postgres -f supabase_data_backup.sql
   ```
4. **Verify Integrity & Constraints:**
   * Run the automated audit script to verify table schemas and indexes:
     ```bash
     node scripts/audit-database.mjs
     ```

---

## 3. OFFLINE / LOCAL MOCK STATE BACKUP

When running in offline/demo mode, state modifications persist to browser `localStorage` under keys `tob_auth_user`, `tob_events_data`, etc.

### Manual Local State Export / Reset:
* To back up local session state, run in browser console:
  ```javascript
  const backup = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('tob_')) backup[key] = localStorage.getItem(key);
  }
  console.log(JSON.stringify(backup, null, 2));
  ```
* To restore clean defaults:
  ```javascript
  localStorage.removeItem('tob_auth_user');
  location.reload();
  ```

---

## 4. BACKUP RETENTION & COMPLIANCE POLICY

| Backup Type | Frequency | Retention Window | Storage Location |
|---|---|---|---|
| **Continuous WAL** | Continuous | 7–30 Days (PITR) | Encrypted S3 / Cloud Bucket |
| **Weekly Logical Dump** | Weekly (Sunday 02:00 IST) | 90 Days | Offsite Encrypted Cold Storage |
| **Pre-Migration Snapshot**| Before any schema update | Permanent / Indefinite | Version-controlled migration folder |
