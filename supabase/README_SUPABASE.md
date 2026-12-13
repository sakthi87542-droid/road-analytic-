# Connecting Supabase & Setting Up Demo Authentication

Follow these beginner-friendly steps to connect this app to a real Supabase PostgreSQL database:

## 1. Create a Supabase Project
1. Go to https://supabase.com and sign in.
2. Click **New Project**, name it `tn-road-accident-monitoring`, and choose a strong database password.
3. Wait ~2 minutes for the database to finish provisioning.

## 2. Create Tables, Triggers, and RLS Policies
1. Open **SQL Editor** in the Supabase dashboard.
2. Copy and run the entire contents of `supabase/schema.sql`.
3. Next, copy and run `supabase/seed.sql` to populate Tamil Nadu, all 38 administrative districts, police units, and stations.

## 3. Create Users in Supabase Auth (No Hardcoded Passwords!)
1. Go to **Authentication -> Users -> Add User -> Create new user**.
2. Create the Chennai District Admin Demo Account:
   - **Email**: `chennai@tnpolice.demo`
   - **Password**: `12345678` *(for local demo only — require a strong password before real deployment!)*
   - Check **Auto Confirm User**.
3. Copy the generated user **UUID** and insert their profile in SQL Editor:
   ```sql
   INSERT INTO public.profiles (
     id, username, email, full_name, designation, badge_number,
     role, state_id, admin_district_id, police_station_id, is_demo_account
   ) VALUES (
     'PASTE-UUID-HERE',
     'chennai',
     'chennai@tnpolice.demo',
     'K. Aravindhan, IPS (Demo)',
     'District Road Safety & Traffic Monitor — Chennai',
     'TN-DA-CHN-01',
     'district_admin',
     'state-tn',
     'dist-chennai',
     NULL,
     TRUE
   );
   ```
4. Similarly, you can create a State Admin (`tn_state_admin@tnpolice.demo`, role `state_admin`) and a Station Officer (`anna_nagar_tiw@tnpolice.demo`, role `station_officer`, `admin_district_id = 'dist-chennai'`, `police_station_id = 'ps-chn-anna-nagar'`).

## 4. Connect Frontend Environment Variables
1. Copy `.env.example` to `.env` in the project root.
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings -> API**.
3. **Never** put `service_role` keys in `.env` or frontend code.
4. Restart `npm run dev` — the app will automatically switch from **Local Demo Mode** to **Live Supabase Mode**!
