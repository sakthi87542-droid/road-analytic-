# Tamil Nadu Road Accident Analysis & Police Monitoring System

A full-stack college internship project built with **React, Vite, Tailwind CSS, Chart.js, jsPDF, and Supabase (PostgreSQL + Auth + Row Level Security)** for monitoring road accidents across all **38 administrative districts** of Tamil Nadu and Tamil Nadu's multi-tier police hierarchy.

## Key Features
- **3 Role-Based Dashboards**:
  1. **State Admin (`state_admin`)**: Statewide monitoring across all 38 districts, district comparisons, station performance, user management, CSV/PDF reports, and audit logs.
  2. **District Admin (`district_admin`)**: Scoped strictly to their assigned district (prioritizing **Chennai District** for demonstration), station submissions, district trends, and update history.
  3. **Police Station Officer (`station_officer`)**: Scoped strictly to their assigned police station to register, update, search, and submit accident reports.
- **Flexible Non-1:1 Police Hierarchy**: Models `Tamil Nadu State -> Police Zone -> Range / Commissionerate -> Police District -> Subdivision -> Circle -> Police Station`, demonstrating real overlaps (e.g., Greater Chennai, Avadi, and Tambaram Commissionerates policing stations inside Chennai administrative district).
- **Interactive Chart.js Analytics**: Monthly trend line, district-wise bar, vehicle category pie, fatalities vs. injuries comparison, year-wise analysis, police station comparison, and high-risk location analysis.
- **CSV & Official PDF Export**: One-click export of filtered datasets.
- **Audit Logging**: Records every `CREATE` and `UPDATE` action automatically.

## Running Locally (Beginner Guide)
1. Install dependencies:
   ```powershell
   npm install
   ```
2. Start the development server:
   ```powershell
   npm run dev
   ```
3. Open the local URL shown in the terminal (usually `http://localhost:5173`).

> **Note on Demo Mode vs. Supabase Mode**:
> If `.env` is not configured, the app runs in **Local Demo Mode** using fictional demo data stored in browser `localStorage` and SHA-256 verification (no plaintext passwords are stored in frontend JS). To test the Chennai District Admin demo account, sign in with username `chennai` and the demo password from your project specification.

## Connecting Supabase (Live Database & Auth)
See [supabase/README_SUPABASE.md](./supabase/README_SUPABASE.md) for step-by-step instructions to execute `supabase/schema.sql`, `supabase/seed.sql`, create Auth users, and configure `.env`.

## Deploying to Vercel
1. Push this project folder to a GitHub repository.
2. Go to [https://vercel.com](https://vercel.com) and click **Add New -> Project**, then import your GitHub repository.
3. Vercel will automatically detect **Vite** (`npm run build`, output directory `dist`). `vercel.json` is already included for SPA routing.
4. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase **anon/public** key (never add `service_role`!)
5. Click **Deploy**. Your app will be live on a `*.vercel.app` HTTPS URL.
6. **Before real-world use**: Remove all demo accounts, require strong passwords in Supabase Auth, and verify RLS policies in Supabase.
