import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../../components/common/BrandLogo';

export default function PoliceLoginPage() {
  const { user, login, requestPasswordReset, authMode } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState(() => {
    try {
      return localStorage.getItem('tn_police_remember_username') || 'chennai';
    } catch {
      return 'chennai';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/police/dashboard" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      await login(identifier, password, remember);
      navigate('/police/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setInfoMsg('');
    if (!identifier.includes('@')) {
      setError('Enter your official email address above to receive a password reset link.');
      return;
    }
    try {
      await requestPasswordReset(identifier);
      setInfoMsg('If an account exists for that email, a password reset link has been sent.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen bg-[#071B36] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl grid lg:grid-cols-12">
        {/* LEFT SIDE: Dark Navy Official Police Context */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#071B36] to-[#123B70] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo className="w-11 h-11" dark />
              <div>
                <p className="font-display font-extrabold text-base tracking-tight">TN ROAD SAFETY</p>
                <p className="text-xs text-slate-300">Authorized Police Management Portal</p>
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-teal-300 text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                Authorized Personnel Only
              </span>
              <h1 className="mt-4 text-2xl sm:text-3xl font-display font-extrabold leading-tight">
                Authorized Police Access
              </h1>
              <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">
                Manage accident reports and monitor road safety within your assigned jurisdiction.
              </p>
            </div>

            {/* Clean Vector Road Safety Shield Graphic */}
            <div className="rounded-2xl bg-white/5 border border-white/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  Local Demonstration Account
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 text-[10px] font-bold">
                  DEMO ACCOUNT
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400 block">Username</span>
                  <code className="font-bold text-white">chennai</code>
                </div>
                <div>
                  <span className="text-slate-400 block">Assigned District</span>
                  <span className="font-semibold text-white">Chennai, Tamil Nadu</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Role</span>
                  <span className="font-medium text-slate-100">District Administrator</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Mode</span>
                  <span className="font-medium text-teal-300">
                    {authMode === 'supabase' ? 'Supabase + Local Demo' : 'Local Demo Preview'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                {[
                  { u: 'chennai', label: 'Chennai Admin' },
                  { u: 'anna_nagar_tiw', label: 'Anna Nagar TIW' },
                  { u: 'guindy_tiw', label: 'Guindy TIW' },
                  { u: 'metro_zone_cmd', label: 'Zone Officer' },
                  { u: 'tn_state_admin', label: 'State Admin' },
                ].map((acc) => (
                  <button
                    key={acc.u}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.u);
                      setError('');
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-semibold transition ${
                      identifier === acc.u
                        ? 'bg-white text-[#071B36]'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-slate-300">
            <Link to="/" className="inline-flex items-center gap-1.5 text-white hover:text-teal-300 font-semibold">
              <ArrowLeft className="w-4 h-4" />
              Return to Public Website
            </Link>
            <span>Academic Demo Only</span>
          </div>
        </div>

        {/* RIGHT SIDE: Secure Login Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-2xl font-display font-bold text-[#071B36]">Officer Sign In</h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              Your authenticated profile automatically determines your role, district, and station permissions.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm text-[#DC2626] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs sm:text-sm text-[#16A34A]">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="police-user" className="block text-xs font-bold uppercase text-[#64748B] mb-1.5">
                Username or Authorized Email
              </label>
              <input
                id="police-user"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. chennai or officer@tnpolice.demo"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#14213D] focus:border-[#2563EB] outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="police-pass" className="block text-xs font-bold uppercase text-[#64748B] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="police-pass"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm text-[#14213D] focus:border-[#2563EB] outline-none"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#14213D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-slate-300 text-[#2563EB]"
                />
                Remember username
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[#2563EB] font-semibold hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-[#071B36] hover:bg-[#123B70] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Authenticating...' : 'Secure Login'}
            </button>
          </form>

          <p className="mt-6 text-[11px] text-[#64748B] leading-relaxed border-t border-slate-100 pt-4">
            <strong>Security Notice:</strong> Public registration is disabled. Weak demo credentials must only be
            used in isolated academic demonstrations and never deployed to production systems.
          </p>
        </div>
      </div>
    </div>
  );
}
