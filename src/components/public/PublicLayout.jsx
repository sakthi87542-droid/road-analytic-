import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowUp,
  Contrast,
  Globe,
  Lock,
  Menu,
  ShieldCheck,
  Type,
  X,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import { useLanguage } from '../../context/LanguageContext';
import { usePublicData } from '../../context/PublicDataContext';
import { useAuth } from '../../context/AuthContext';

export default function PublicLayout({ children }) {
  const { lang, toggleLang, t, a11y, toggleLargeText, toggleHighContrast } = useLanguage();
  const { lastUpdated } = usePublicData();
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setShowTopBtn(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/districts', label: t.nav.districts },
    { to: '/accidents', label: t.nav.records },
    { to: '/analytics', label: t.nav.analytics },
    { to: '/compare', label: t.nav.compare },
    { to: '/road-safety', label: t.nav.roadSafety },
    { to: '/reports', label: t.nav.reports },
    { to: '/about', label: t.nav.about },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#14213D]">
      {/* A. Top Thin Navy Information Bar */}
      <div className="no-print bg-[#071B36] text-white text-xs border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="font-semibold tracking-wide">{t.topBarTitle}</span>
            <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/30 font-semibold text-[11px]">
              {t.demoBadge}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="hidden md:inline text-slate-300 text-[11px]">
              {t.lastUpdated}: {new Date(lastUpdated).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </span>

            {/* Accessibility Controls */}
            <button
              type="button"
              onClick={toggleLargeText}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] transition ${
                a11y.largeText
                  ? 'bg-white text-[#071B36] border-white font-semibold'
                  : 'border-white/25 text-slate-200 hover:bg-white/10'
              }`}
              title="Toggle larger text"
            >
              <Type className="w-3 h-3" />
              <span className="hidden sm:inline">{t.textSize}</span>
            </button>

            <button
              type="button"
              onClick={toggleHighContrast}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] transition ${
                a11y.highContrast
                  ? 'bg-white text-[#071B36] border-white font-semibold'
                  : 'border-white/25 text-slate-200 hover:bg-white/10'
              }`}
              title="Toggle high contrast"
            >
              <Contrast className="w-3 h-3" />
              <span className="hidden sm:inline">{t.contrast}</span>
            </button>

            {/* English | தமிழ் Language Switcher */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#123B70] hover:bg-[#2563EB] border border-white/25 font-semibold text-[11px] transition"
              aria-label="Switch language between English and Tamil"
            >
              <Globe className="w-3 h-3" />
              <span>{lang === 'en' ? 'English | தமிழ்' : 'தமிழ் | English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* B. Sticky Main Navigation Bar */}
      <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <BrandLogo className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <p className="font-display font-extrabold text-sm sm:text-base tracking-tight text-[#071B36] leading-tight truncate">
                {t.brandName}
              </p>
              <p className="text-[11px] text-[#64748B] truncate">{t.brandSub}</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main Public Navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-xs xl:text-sm font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-[#eef3fa] text-[#2563EB]'
                      : 'text-[#14213D] hover:bg-slate-100'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Police Login Button + Mobile Menu Button */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={user ? '/police/dashboard' : '/police/login'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071B36] hover:bg-[#123B70] text-white text-xs sm:text-sm font-semibold shadow-xs transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{user ? t.nav.policePortal : t.nav.policeLogin}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#14213D] hover:bg-slate-100"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1 shadow-lg">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `block px-3 py-2.5 rounded-lg text-sm font-semibold ${
                    isActive ? 'bg-[#eef3fa] text-[#2563EB]' : 'text-[#14213D] hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* I. Professional Public Footer */}
      <footer className="no-print bg-[#071B36] text-white mt-14 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo className="w-10 h-10" dark />
              <div>
                <p className="font-display font-bold text-base">{t.brandName}</p>
                <p className="text-xs text-slate-300">Tamil Nadu Road Safety Portal</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-300 leading-relaxed">
              {t.footer.internshipNote} {t.footer.fictionalNote}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/10 text-teal-200 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Privacy-Safe Public Summaries</span>
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-slate-200 mb-3">
              Quick Links
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/" className="hover:text-white">{t.nav.home}</Link></li>
              <li><Link to="/districts" className="hover:text-white">{t.nav.districts}</Link></li>
              <li><Link to="/analytics" className="hover:text-white">{t.nav.analytics}</Link></li>
              <li><Link to="/compare" className="hover:text-white">{t.nav.compare}</Link></li>
              <li><Link to="/reports" className="hover:text-white">{t.nav.reports}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-slate-200 mb-3">
              Featured Districts
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/district/chennai" className="hover:text-white">Chennai District</Link></li>
              <li><Link to="/district/coimbatore" className="hover:text-white">Coimbatore District</Link></li>
              <li><Link to="/district/madurai" className="hover:text-white">Madurai District</Link></li>
              <li><Link to="/district/tiruchirappalli" className="hover:text-white">Tiruchirappalli District</Link></li>
              <li><Link to="/district/salem" className="hover:text-white">Salem District</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-slate-200 mb-3">
              Governance &amp; Portal Access
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              <li><Link to="/about" className="hover:text-white">{t.footer.about}</Link></li>
              <li><Link to="/privacy" className="hover:text-white">{t.footer.privacy}</Link></li>
              <li><Link to="/road-safety" className="hover:text-white">{t.nav.roadSafety}</Link></li>
              <li>
                <Link to="/police/login" className="inline-flex items-center gap-1.5 text-teal-300 hover:text-white font-semibold">
                  <Lock className="w-3.5 h-3.5" />
                  {t.nav.policeLogin}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 py-4 px-4 sm:px-6 text-center text-xs text-slate-300">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>{t.footer.internshipNote}</span>
            <span>{t.footer.fictionalNote}</span>
          </div>
        </div>
      </footer>

      {/* Back-to-top button */}
      {showTopBtn && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="no-print fixed bottom-5 right-5 z-40 p-3 rounded-full bg-[#071B36] hover:bg-[#2563EB] text-white shadow-lg border border-white/20 transition"
          aria-label="Back to top"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
