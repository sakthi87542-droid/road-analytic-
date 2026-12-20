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
import { getDefaultPoliceRoute, useAuth } from '../../context/AuthContext';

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
    { to: '/accidents', label: t.nav.records },
    { to: '/police-stations', label: t.nav.policeStations },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#050B09] text-[#F5F7F6]">
      {/* A. Top Thin Deep-Black / Forest Information Bar */}
      <div className="no-print bg-[#050B09] text-[#F5F7F6] text-xs border-b border-[#263D34]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="font-semibold tracking-wide text-[#F5F7F6]">{t.topBarTitle}</span>
            <span className="px-2 py-0.5 rounded bg-[#101C18] text-[#A6FFE0] border border-[#263D34] font-semibold text-[11px]">
              {t.demoBadge}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="hidden md:inline text-[#A5B5AE] text-[11px]">
              {t.lastUpdated}: {new Date(lastUpdated).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </span>

            {/* Accessibility Controls */}
            <button
              type="button"
              onClick={toggleLargeText}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] transition ${
                a11y.largeText
                  ? 'bg-[#00C99A] text-[#050B09] border-[#00C99A] font-semibold'
                  : 'border-[#263D34] text-[#A5B5AE] hover:bg-[#101C18] hover:text-[#F5F7F6]'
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
                  ? 'bg-[#00C99A] text-[#050B09] border-[#00C99A] font-semibold'
                  : 'border-[#263D34] text-[#A5B5AE] hover:bg-[#101C18] hover:text-[#F5F7F6]'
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
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#101C18] hover:bg-[#00C99A] hover:text-[#050B09] text-[#A6FFE0] border border-[#263D34] font-semibold text-[11px] transition"
              aria-label="Switch language between English and Tamil"
            >
              <Globe className="w-3 h-3" />
              <span>{lang === 'en' ? 'English | தமிழ்' : 'தமிழ் | English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* B. Sticky Main Navigation Bar */}
      <header className="no-print sticky top-0 z-40 bg-[#0B1713]/90 backdrop-blur-xl border-b border-[#263D34]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-w-0">
            <BrandLogo className="w-10 h-10 shrink-0" dark />
            <div className="min-w-0">
              <p className="font-display font-extrabold text-sm sm:text-base tracking-tight text-[#F5F7F6] leading-tight truncate">
                {t.brandName}
              </p>
              <p className="text-[11px] text-[#A5B5AE] truncate">{t.brandSub}</p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1.5" aria-label="Main Public Navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-xl text-xs xl:text-sm font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-[#00C99A]/15 text-[#A6FFE0] border border-[#00C99A]/35 shadow-[0_0_18px_-6px_rgba(0,201,154,0.45)]'
                      : 'text-[#A5B5AE] hover:text-[#F5F7F6] hover:bg-[#101C18] border border-transparent'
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
              to={user ? getDefaultPoliceRoute(user) : '/police/login'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00C99A] hover:bg-[#A6FFE0] text-[#050B09] text-xs sm:text-sm font-bold shadow-[0_0_24px_-8px_rgba(0,201,154,0.65)] transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{user ? t.nav.policePortal : t.nav.policeLogin}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 rounded-xl border border-[#263D34] bg-[#101C18] text-[#F5F7F6] hover:border-[#00C99A]"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0B1713] border-t border-[#263D34] px-4 py-3 space-y-1 shadow-xl">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `block px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#00C99A]/15 text-[#A6FFE0] border border-[#00C99A]/30'
                      : 'text-[#A5B5AE] hover:bg-[#101C18] hover:text-[#F5F7F6]'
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
      <footer className="no-print bg-[#0B1713] text-[#F5F7F6] mt-16 border-t border-[#263D34]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo className="w-10 h-10" dark />
              <div>
                <p className="font-display font-bold text-base text-[#F5F7F6]">{t.brandName}</p>
                <p className="text-xs text-[#A5B5AE]">Chennai Road Safety Portal</p>
              </div>
            </div>
            <p className="mt-4 text-xs text-[#A5B5AE] leading-relaxed">
              {t.footer.internshipNote} {t.footer.fictionalNote}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#101C18] border border-[#263D34] text-[#A6FFE0] text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00C99A]" />
              <span>Privacy-Safe Public Summaries</span>
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#F5F7F6] mb-3">
              Quick Links
            </h3>
            <ul className="space-y-2 text-xs text-[#A5B5AE]">
              <li><Link to="/" className="hover:text-[#A6FFE0] transition">{t.nav.home}</Link></li>
              <li><Link to="/accidents" className="hover:text-[#A6FFE0] transition">{t.nav.records}</Link></li>
              <li><Link to="/police-stations" className="hover:text-[#A6FFE0] transition">{t.nav.policeStations}</Link></li>
              <li><Link to="/privacy" className="hover:text-[#A6FFE0] transition">{t.footer.privacy}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#F5F7F6] mb-3">
              Public Safety Information
            </h3>
            <ul className="space-y-2 text-xs text-[#A5B5AE]">
              <li><Link to="/privacy" className="hover:text-[#A6FFE0] transition">{t.footer.privacy}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display font-bold text-sm uppercase tracking-wider text-[#F5F7F6] mb-3">
              Governance &amp; Portal Access
            </h3>
            <ul className="space-y-2 text-xs text-[#A5B5AE]">
              <li><Link to="/privacy" className="hover:text-[#A6FFE0] transition">{t.footer.privacy}</Link></li>
              <li>
                <Link to="/police/login" className="inline-flex items-center gap-1.5 text-[#00C99A] hover:text-[#A6FFE0] font-semibold transition">
                  <Lock className="w-3.5 h-3.5" />
                  {t.nav.policeLogin}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#263D34] py-4 px-4 sm:px-6 text-center text-xs text-[#A5B5AE]">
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
          className="no-print fixed bottom-5 right-5 z-40 p-3 rounded-full bg-[#101C18] hover:bg-[#00C99A] hover:text-[#050B09] text-[#A6FFE0] shadow-xl border border-[#263D34] transition"
          aria-label="Back to top"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
