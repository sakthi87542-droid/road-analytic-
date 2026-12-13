import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react';
import { ADMIN_DISTRICTS, POLICE_STATIONS, getDistrictName, getStationById } from '../data/tamilNaduHierarchy';
import { ROLE_LABELS } from '../data/demoUsers';
import {
  createDemoManagedUser,
  fetchUsersList,
  resetLocalDemoStore,
  toggleUserActiveStatus,
} from '../services/dataService';
import { isSupabaseConfigured } from '../services/supabaseClient';

export function UserManagementView({ user }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(null);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    designation: '',
    badgeNumber: '',
    role: 'district_admin',
    adminDistrictId: 'dist-madurai',
    policeStationId: 'ps-madurai',
    password: '',
  });

  async function loadUsers() {
    setLoading(true);
    try {
      const list = await fetchUsersList(user);
      setUsers(list);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [user]);

  async function handleCreateUser(e) {
    e.preventDefault();
    setMessage(null);
    if (form.password.length < 8) {
      setMessage({ type: 'error', text: 'Password must be at least 8 characters.' });
      return;
    }
    try {
      await createDemoManagedUser(form, form.password, user);
      setMessage({ type: 'success', text: `Created demo account "${form.username}" successfully.` });
      setForm((p) => ({ ...p, username: '', fullName: '', designation: '', badgeNumber: '', password: '' }));
      await loadUsers();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleToggle(targetId) {
    try {
      await toggleUserActiveStatus(targetId, user);
      await loadUsers();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  const stationsInDistrict = POLICE_STATIONS.filter((s) => s.adminDistrictId === form.adminDistrictId);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-lg font-display font-bold text-navy-950 flex items-center gap-2">
          <Users className="w-5 h-5 text-navy-700" />
          State Administrator — Authorized Account Management
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Manage District Administrator and Police Station Officer assignments across Tamil Nadu
        </p>

        {message && (
          <div
            className={`mt-4 rounded-lg px-4 py-3 text-xs border ${
              message.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Create Account Form (Local Demo Mode) */}
        <form onSubmit={handleCreateUser} className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-navy-950 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-navy-700" />
              Provision New Officer Account
            </h3>
            {isSupabaseConfigured && (
              <span className="text-[11px] text-amber-700 font-medium">
                Live Mode: Create Auth users in Supabase Dashboard
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Username (e.g. madurai_admin)"
              value={form.username}
              onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            />
            <input
              type="text"
              required
              placeholder="Officer Full Name"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            />
            <input
              type="text"
              required
              placeholder="Designation"
              value={form.designation}
              onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            />
            <input
              type="password"
              required
              placeholder="Password (min 8 chars)"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            />

            <select
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              <option value="district_admin">District Administrator</option>
              <option value="station_officer">Police Station Officer</option>
            </select>

            <select
              value={form.adminDistrictId}
              onChange={(e) => {
                const distId = e.target.value;
                const firstSt = POLICE_STATIONS.find((s) => s.adminDistrictId === distId)?.id || '';
                setForm((p) => ({ ...p, adminDistrictId: distId, policeStationId: firstSt }));
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
            >
              {ADMIN_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.number}. {d.name}
                </option>
              ))}
            </select>

            {form.role === 'station_officer' && (
              <select
                value={form.policeStationId}
                onChange={(e) => setForm((p) => ({ ...p, policeStationId: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {stationsInDistrict.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="submit"
              className="rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold px-4 py-2"
            >
              Create Account
            </button>
          </div>
        </form>

        {/* Users Table */}
        <div className="mt-5 overflow-x-auto">
          {loading ? (
            <p className="text-xs text-slate-500 py-6 text-center">Loading authorized accounts...</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Officer &amp; Username</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Assigned Scope</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <span className="font-semibold text-navy-950 block">{u.fullName}</span>
                      <span className="font-mono text-[11px] text-slate-500">
                        @{u.username} &bull; {u.badgeNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium">{ROLE_LABELS[u.role]}</td>
                    <td className="py-3 px-4 text-slate-600">
                      {u.role === 'state_admin'
                        ? 'Tamil Nadu Statewide'
                        : u.role === 'district_admin'
                        ? `${getDistrictName(u.adminDistrictId)} District`
                        : `${getStationById(u.policeStationId)?.name || u.policeStationId} (${getDistrictName(
                            u.adminDistrictId
                          )})`}
                    </td>
                    <td className="py-3 px-4">
                      {u.isDemoAccount ? (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          DEMO ACCOUNT
                        </span>
                      ) : (
                        <span className="text-slate-600">Standard</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {u.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => handleToggle(u.id)}
                          className="text-navy-800 font-semibold hover:underline"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export function SettingsView({ user, authMode, onDataReset }) {
  const [resetDone, setResetDone] = useState(false);

  function handleReset() {
    resetLocalDemoStore();
    setResetDone(true);
    if (onDataReset) onDataReset();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="pb-4 border-b border-slate-200">
          <h2 className="text-lg font-display font-bold text-navy-950 flex items-center gap-2">
            <Shield className="w-5 h-5 text-navy-700" />
            Officer Profile, Database Connection &amp; Security Settings
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review your assigned jurisdiction and Supabase deployment checklist
          </p>
        </div>

        {/* Profile Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div>
            <span className="text-slate-500 block">Officer Name</span>
            <span className="font-semibold text-navy-950">{user.fullName}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Username / Badge</span>
            <span className="font-semibold text-navy-950">
              @{user.username} ({user.badgeNumber})
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Assigned Role</span>
            <span className="font-semibold text-navy-950">{ROLE_LABELS[user.role]}</span>
          </div>
          <div>
            <span className="text-slate-500 block">Jurisdiction Scope</span>
            <span className="font-semibold text-navy-950">
              {user.role === 'state_admin'
                ? 'Tamil Nadu (All 38 Districts)'
                : user.role === 'district_admin'
                ? `${getDistrictName(user.adminDistrictId)} District`
                : getStationById(user.policeStationId)?.name}
            </span>
          </div>
        </div>

        {/* Database Mode */}
        <div className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-navy-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-navy-950">
                Database Mode: {authMode === 'supabase' ? 'Connected to Supabase PostgreSQL' : 'Local Demo Mode (Offline Dataset)'}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {authMode === 'supabase'
                  ? 'All reads, writes, authentication, and RLS policies are live on Supabase.'
                  : 'Running with fictional demo records stored in your browser. Run supabase/schema.sql and add VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in .env to switch to live Supabase.'}
              </p>
            </div>
          </div>
          {authMode !== 'supabase' && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Local Demo Data
            </button>
          )}
        </div>

        {resetDone && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            Local demo dataset and audit logs restored to initial fictional state.
          </div>
        )}

        {/* Security Checklist */}
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1.5">
          <p className="font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            Pre-Deployment Security Checklist
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>Replace all demo accounts and weak demo passwords before production use.</li>
            <li>Never expose Supabase <code>service_role</code> keys in frontend code or <code>VITE_</code> variables.</li>
            <li>Verify PostgreSQL Row Level Security (RLS) policies in <code>supabase/schema.sql</code> are enabled.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
