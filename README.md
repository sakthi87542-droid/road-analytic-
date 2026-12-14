# Tamil Nadu Road Safety & Accident Intelligence Portal (v2)

> **Academic Demonstration Project — Fictional Data**  
> Developed as a full-stack college internship project. All accident records, police postings, and analytics are fictional for academic demonstration.

## Two-Environment Architecture

### 1. Public Road Accident Information Portal (No Login Required)
- `/` — Public Homepage with 38-district interactive Tamil Nadu GeoJSON vector map, animated KPI cards, 3-mode district explorer, 6 state charts, published records table, and verified Indian road safety helplines (`112`, `108`, `1033`).
- `/districts` — All 38 administrative districts directory with locally stored Favourites and Recently Viewed districts.
- `/district/:slug` — Reusable dynamic district page (all 38 districts, e.g., `/district/chennai`, `/district/coimbatore`, `/district/madurai`) with Leaflet generalized area map, 6 KPIs, 10 interactive charts, and sanitized records.
- `/accidents` & `/accidents/:publicId` — Searchable published accident registry and print-friendly read-only public summary.
- `/analytics` — Full interactive analytics dashboard (9 global filters, 11 charts, calculated insights).
- `/compare` — Side-by-side 2–3 district comparison with methodological exposure guidance.
- `/reports`, `/road-safety`, `/about`, `/privacy` — Downloadable PDF, CSV, and Excel (`.xlsx`) reports and project documentation.

### 2. Secure Police Management Portal (Role-Based Access Control)
- `/police/login` — Separate split-screen login (`Authorized Personnel Only`).
- `/police/dashboard`, `/police/accidents`, `/police/accidents/new`, `/police/accidents/:id`, `/police/accidents/:id/edit`
- `/police/drafts`, `/police/submissions`, `/police/approvals`, `/police/stations`, `/police/analytics`, `/police/reports`, `/police/audit`, `/police/users`, `/police/settings`
- 4-Step Multi-Step Accident Form (`React Hook Form` + `Zod`) with future-date blocking, multi-vehicle selection, separate internal/public summaries, and optimistic concurrency checks.
- Complete approval lifecycle (`Draft -> Submitted -> Under Review -> Approved -> Published`, plus `Returned for Correction -> Resubmitted`) and proposed revision tracking (`accident_revisions`) so published public summaries stay intact until corrections are approved.

## Normalized 14-Table Supabase PostgreSQL Database
Defined in [supabase/migrations/202612140001_v2_schema.sql](./supabase/migrations/202612140001_v2_schema.sql) and seeded via [supabase/seed.sql](./supabase/seed.sql) + [scripts/generate_seed.mjs](./scripts/generate_seed.mjs):

```
states ──< admin_districts ──< published_accident_records (Public SELECT ONLY)
   │               │
   ├──< police_units (self-FK hierarchy) ──< police_unit_districts >── admin_districts
   │               │
   └──< police_stations ──< station_districts >── admin_districts
                   │
profiles (auth.users) ──< user_jurisdictions
   │
accident_records ──< accident_vehicles
        │
        ├──< accident_revisions
        ├──< audit_logs (immutable)
        └──< notifications
```

## Quick Start & Supabase Auth Setup
1. **Install & Run Locally**:
   ```powershell
   npm install
   npm run dev
   ```
2. **Environment Variables**: Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key only — never put `service_role` in frontend code).
3. **Provision Demo Auth Users in Supabase**:
   ```powershell
   $env:SUPABASE_URL="https://xqrixhoymfrbqdinvfky.supabase.co"
   $env:SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"
   $env:DEMO_CHENNAI_PASSWORD="<your-demo-password>"
   node scripts/seed_demo_auth.mjs
   ```
4. **Deploy to Vercel**: Push to GitHub, import into Vercel (`vercel.json` handles SPA rewrites), add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Environment Variables, and deploy. Replace all demo accounts before production use.
