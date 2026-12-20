import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { getDefaultPoliceRoute, useAuth } from '../../context/AuthContext';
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
    return <Navigate to={getDefaultPoliceRoute(user)} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const signedInUser = await login(identifier, password, remember);
      navigate(getDefaultPoliceRoute(signedInUser), { replace: true });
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
    <div className="min-h-screen bg-[#050B09] relative overflow-hidden flex items-center justify-center p-4 sm:p-8 text-[#F5F7F6]">
      {/* Subtle emerald atmospheric glow */}
      <div className="absolute -top-28 -left-28 w-96 h-96 rounded-full bg-[#00C99A]/15 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-28 -right-28 w-96 h-96 rounded-full bg-[#A6FFE0]/10 blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative max-w-5xl w-full bg-[#101C18] rounded-3xl border border-[#263D34] overflow-hidden shadow-[0_24px_70px_-15px_rgba(0,0,0,0.85)] grid lg:grid-cols-12"
      >
        {/* LEFT SIDE: Dark Forest Official Police Context */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#0B1713] via-[#101C18] to-[#081F18] border-b lg:border-b-0 lg:border-r border-[#263D34] text-[#F5F7F6] p-8 sm:p-10 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <BrandLogo className="w-11 h-11" dark />
              <div>
                <p className="font-display font-extrabold text-base tracking-tight text-[#F5F7F6]">CHENNAI ROAD SAFETY</p>
                <p className="text-xs text-[#A5B5AE]">Chennai Police Management Portal</p>
              </div>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#050B09] border border-[#263D34] text-[#A6FFE0] text-[11px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00C99A]" />
                Authorized Personnel Only
              </span>
              <h1 className="mt-4 text-2xl sm:text-3xl font-display font-extrabold leading-tight">
                Authorized{' '}
                <span className="bg-gradient-to-r from-[#A6FFE0] to-[#00C99A] bg-clip-text text-transparent">
                  Police Access
                </span>
              </h1>
              <p className="mt-2.5 text-sm text-[#A5B5AE] leading-relaxed">
                Manage accident reports and monitor road safety within your assigned jurisdiction.
              </p>
            </div>

            {/* Clean Vector Road Safety Shield Graphic */}
            <div className="rounded-2xl bg-[#050B09]/70 border border-[#263D34] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#A6FFE0] flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#00C99A]" />
                  Local Demonstration Account
                </span>
                <span className="px-2 py-0.5 rounded bg-[#00C99A]/15 border border-[#00C99A]/35 text-[#A6FFE0] text-[10px] font-bold">
                  DEMO ACCOUNT
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#A5B5AE] block">Username</span>
                  <code className="font-bold text-[#F5F7F6]">chennai</code>
                </div>
                <div>
                  <span className="text-[#A5B5AE] block">Assigned District</span>
                  <span className="font-semibold text-[#F5F7F6]">Chennai, Tamil Nadu</span>
                </div>
                <div>
                  <span className="text-[#A5B5AE] block">Role</span>
                  <span className="font-medium text-[#F5F7F6]">District Administrator</span>
                </div>
                <div>
                  <span className="text-[#A5B5AE] block">Mode</span>
                  <span className="font-medium text-[#00C99A]">
                    {authMode === 'supabase' ? 'Supabase + Local Demo' : 'Local Demo Preview'}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#263D34] flex flex-wrap gap-1.5">
                {[
                  { u: 'chennai', label: 'Chennai District Officer' },
                  { u: 'anna_nagar_tiw', label: 'Anna Nagar TIW' },
                  { u: 'guindy_tiw', label: 'Guindy TIW' },
                  { u: 'metro_zone_cmd', label: 'Chennai Metro Zone' },
                ].map((acc) => (
                  <button
                    key={acc.u}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.u);
                      setError('');
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                      identifier === acc.u
                        ? 'bg-[#00C99A] text-[#050B09]'
                        : 'bg-[#101C18] border border-[#263D34] text-[#A5B5AE] hover:border-[#00C99A] hover:text-[#A6FFE0]'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#263D34] flex items-center justify-between text-xs text-[#A5B5AE]">
            <Link to="/" className="inline-flex items-center gap-1.5 text-[#F5F7F6] hover:text-[#A6FFE0] font-semibold transition">
              <ArrowLeft className="w-4 h-4 text-[#00C99A]" />
              Return to Public Website
            </Link>
            <span>Academic Demo Only</span>
          </div>
        </div>

        {/* RIGHT SIDE: Secure Login Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center bg-[#101C18]">
          <div className="mb-6">
            <h2 className="text-2xl font-display font-bold text-[#F5F7F6]">Officer Sign In</h2>
            <p className="text-xs sm:text-sm text-[#A5B5AE] mt-1">
              Your authenticated profile automatically determines your role, district, and station permissions.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-500/15 border border-red-500/40 p-3.5 text-xs sm:text-sm text-red-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F87171]" />
              <span>{error}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-xl bg-[#00C99A]/15 border border-[#00C99A]/40 p-3.5 text-xs sm:text-sm text-[#A6FFE0]">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="police-user" className="block text-xs font-bold uppercase text-[#A5B5AE] mb-1.5">
                Username or Authorized Email
              </label>
              <input
                id="police-user"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. chennai or officer@tnpolice.demo"
                className="w-full rounded-xl border border-[#263D34] bg-[#0B1713] px-3.5 py-2.5 text-sm text-[#F5F7F6] placeholder-[#A5B5AE]/60 focus:border-[#00C99A] outline-none transition"
                required
              />
            </div>

            <div>
              <label htmlFor="police-pass" className="block text-xs font-bold uppercase text-[#A5B5AE] mb-1.5">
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
                  className="w-full rounded-xl border border-[#263D34] bg-[#0B1713] px-3.5 py-2.5 pr-10 text-sm text-[#F5F7F6] placeholder-[#A5B5AE]/60 focus:border-[#00C99A] outline-none transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5B5AE] hover:text-[#A6FFE0]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="inline-flex items-center gap-2 text-[#A5B5AE] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="rounded border-[#263D34] bg-[#0B1713] text-[#00C99A]"
                />
                Remember username
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="text-[#00C99A] hover:text-[#A6FFE0] font-semibold hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] disabled:opacity-60 text-[#050B09] text-sm font-bold flex items-center justify-center gap-2 shadow-[0_0_26px_-8px_rgba(0,201,154,0.75)] transition"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Authenticating...' : 'Secure Login'}
            </button>
          </form>

          <p className="mt-6 text-[11px] text-[#A5B5AE] leading-relaxed border-t border-[#263D34] pt-4">
            <strong className="text-[#F5F7F6]">Security Notice:</strong> Public registration is disabled. Weak demo credentials must only be
            used in isolated academic demonstrations and never deployed to production systems.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
