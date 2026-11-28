# Security Policy & Architecture — TravelOnBuddy

## Supported Architecture
TravelOnBuddy is an enterprise-grade React + TypeScript + Vite application backed by **Supabase** (PostgreSQL + Supabase Auth + Row Level Security) and deployed on **Vercel** / **GitHub Pages**.

---

## Complete Security Hardening Matrix

| Security Layer | Threat Vector Addressed | Defense Mechanism Implemented |
|---|---|---|
| **Environment & Secrets** | Leaked secrets, scanning `.env` | `.gitignore` blocks `.env*`, `.pem`, `.key`, `*.sql`; `vercel.json` intercepts & blocks file scanning probes. |
| **Authentication Service** | Privilege escalation on registration | `authService.register` strictly enforces role `traveler` or `buddy`; directly prohibits admin self-assignment. |
| **Session & Storage** | LocalStorage manipulation for admin bypass | `AppContext` validates any stored `admin` role against trusted admin identity (`admin@travelonbuddy.com`); demotes unauthorized claims to `traveler`. |
| **Profile Mutation** | Client-side privilege escalation | `updateCurrentUserProfile` strips `id`, `role`, and `email` before state update and persistence. |
| **Route Guards** | Direct URL tampering to `/admin/*` | `ProtectedRoleRoute` double-checks authenticated admin identity against authorized admin emails before rendering admin layouts. |
| **Database Policies (RLS)** | Direct API patching to change role | PostgreSQL RLS WITH CHECK policy + `check_profile_role_security` trigger blocks any non-admin role mutation at database engine level. |
| **HTTP Security Headers** | Clickjacking, MIME-sniffing, XSS, framing | Comprehensive `vercel.json` headers: CSP, HSTS, X-Frame-Options: DENY, nosniff, COOP, CORP. |
| **Input Sanitization** | Buffer overflow, ReDoS, XSS | Contact and booking forms enforce strict regex and length limits (RFC 5321 emails, 100-char names, 3000-char messages). |

---

## Production Security Verification

### 1. Environment Variables Protection
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are provided to client bundles.
- Never place database connection strings (`postgresql://...`) or `SUPABASE_SERVICE_ROLE_KEY` in frontend `.env`.
- Vercel rejects requests to `/.env`, `/.git`, `package.json`, and `*.sql`.

### 2. Administrator Access Protocol
- The administrative portal `/admin/*` is locked to authorized administrative credentials.
- In offline/demo mode, only pre-configured trusted administrator accounts can access admin modules.
- In Supabase live mode, the user must have their profile `role = 'admin'` verified by the database RLS policies.

### 3. Vulnerability Reporting & Response
If you discover a potential security vulnerability in TravelOnBuddy, report it directly to:
- **Email:** `security@travelonbuddy.com` / `rajeev829927@gmail.com`
- All verified issues will be patched and credited according to responsible disclosure standards.
