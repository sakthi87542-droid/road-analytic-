import React, { useState } from 'react';
import {
  AlertTriangle,
  Database,
  Eye,
  EyeOff,
  Lock,
  Shield,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, authMode } = useAuth();
  const [username, setUsername] = useState('chennai');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 flex flex-col justify-between p-4 sm:p-8">
      {/* Top Official Header Strip */}
      <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 text-white/90 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center">
            <Shield className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <p className="font-semibold tracking-wide uppercase text-white">
              Government of Tamil Nadu — Road Safety &amp; Traffic Wing
            </p>
            <p className="text-navy-200 text-[11px]">
              Integrated Road Accident Analysis &amp; Police Monitoring Portal
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              authMode === 'supabase'
                ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            {authMode === 'supabase' ? 'Supabase Auth Connected' : 'Local Demo Mode (Offline Dataset)'}
          </span>
        </div>
      </div>

      {/* Main Centered Login Card */}
      <div className="max-w-5xl w-full mx-auto my-8 grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Info Panel */}
        <div className="lg:col-span-6 bg-white/5 backdrop-blur-md border border-white/15 rounded-2xl p-6 sm:p-8 text-white flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-400/20 text-amber-200 text-xs font-semibold uppercase tracking-wider border border-amber-300/30">
              <ShieldCheck className="w-3.5 h-3.5" />
              Role-Based Police Command System
            </span>
            <h1 className="mt-4 text-2xl sm:text-3xl font-display font-bold leading-tight">
              Tamil Nadu Road Accident Analysis &amp; Police Monitoring
            </h1>
            <p className="mt-3 text-sm text-navy-100 leading-relaxed">
              Unified statewide accident registry covering all 38 administrative districts and Tamil Nadu&apos;s
              multi-tier police hierarchy (Zones, Ranges/Commissionerates, Police Districts, Subdivisions, Circles,
              and Stations).
            </p>

            {/* Demo Account Card */}
            <div className="mt-6 rounded-xl bg-navy-950/70 border border-amber-400/30 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  Chennai District Admin — Demo Account
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-semibold">
                  DEMO ACCOUNT
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-navy-100 mt-2">
                <div>
                  <span className="text-navy-300 block">Username</span>
                  <code className="text-white font-semibold">chennai</code>
                </div>
                <div>
                  <span className="text-navy-300 block">Assigned District</span>
                  <span className="text-white font-semibold">Chennai (Tamil Nadu)</span>
                </div>
                <div>
                  <span className="text-navy-300 block">Role</span>
                  <span className="text-white font-medium">District Administrator</span>
                </div>
                <div>
                  <span className="text-navy-300 block">Demo Password</span>
                  <span className="text-navy-200 italic">Enter local demo password</span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-white/10">
                <p className="text-[11px] text-navy-200 mb-2">Quick-select demo username to test other roles:</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { u: 'chennai', label: 'Chennai District Admin' },
                    { u: 'tn_state_admin', label: 'State Admin' },
                    { u: 'anna_nagar_tiw', label: 'Station Officer (Anna Nagar)' },
                    { u: 'guindy_tiw', label: 'Station Officer (Guindy)' },
                  ].map((item) => (
                    <button
                      key={item.u}
                      type="button"
                      onClick={() => {
                        setUsername(item.u);
                        setError('');
                      }}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition ${
                        username === item.u
                          ? 'bg-white text-navy-900 border-white'
                          : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 text-xs text-amber-200/90 bg-amber-500/10 border border-amber-400/20 rounded-lg p-3">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <p>
              <strong>Security Notice:</strong> Demo accounts are for local academic development only. Passwords are
              not hardcoded in frontend JavaScript. Connect Supabase Auth and enforce strong passwords before real
              deployment.
            </p>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="lg:col-span-6 bg-white rounded-2xl shadow-2xl p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-display font-bold text-navy-950">Authorized Officer Sign In</h2>
            <p className="text-sm text-slate-500 mt-1">
              Sign in to access your State, District, or Police Station monitoring dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Officer Username or Official Email
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. chennai or officer@tnpolice.demo"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-navy-900 hover:bg-navy-800 disabled:opacity-60 text-white font-semibold py-2.5 px-4 rounded-lg transition flex items-center justify-center gap-2 shadow-sm"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Verifying Credentials...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-500 space-y-1.5">
            <p className="font-semibold text-slate-700">Role-Based Redirection:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>
                <strong>State Admin:</strong> Statewide Tamil Nadu monitoring across all 38 districts
              </li>
              <li>
                <strong>District Admin (e.g. chennai):</strong> Restricted strictly to assigned district
              </li>
              <li>
                <strong>Station Officer:</strong> Restricted strictly to assigned police station
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-6xl w-full mx-auto text-center text-xs text-navy-300">
        College Internship Demonstration Project — Tamil Nadu Road Accident Analysis &amp; Police Monitoring System
      </div>
    </div>
  );
}
