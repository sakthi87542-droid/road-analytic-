import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FileClock,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Scale,
  Search,
  Send,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePublicData } from '../../context/PublicDataContext';
import { ROLE_LABELS } from '../../data/demoDataset';
import { getDistrictName, getStationById } from '../../data/tamilNaduHierarchy';
import { fetchPolicePortalData } from '../../services/dataService';
import BrandLogo from '../common/BrandLogo';

const PoliceDataContext = createContext(null);

export function usePoliceData() {
  const ctx = useContext(PoliceDataContext);
  if (!ctx) throw new Error('usePoliceData must be used inside PoliceLayout');
  return ctx;
}

export function ProtectedPoliceRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#071B36] flex items-center justify-center text-white text-sm">
        Verifying officer session...
      </div>
    );
  }
  if (!user) return <Navigate to="/police/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return <Outlet />;
}

export default function PoliceLayout() {
  const { user, authMode, logout } = useAuth();
  const { refreshPublicData } = usePublicData();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const [records, setRecords] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshPoliceData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchPolicePortalData(user, authMode);
      setRecords(data.records);
      setAuditLogs(data.auditLogs);
      setNotifications(data.notifications);
    } catch (err) {
      setError(err.message || 'Unable to load police records.');
    } finally {
      setLoading(false);
    }
  }, [user, authMode]);

  useEffect(() => {
    refreshPoliceData();
  }, [refreshPoliceData]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const syncAllData = useCallback(async () => {
    await Promise.all([refreshPoliceData(), refreshPublicData()]);
  }, [refreshPoliceData, refreshPublicData]);

  const sidebarItems = useMemo(() => {
    if (!user) return [];
    const r = user.role;
    return [
      { to: '/police/dashboard', label: 'Dashboard', icon: LayoutDashboard, show: true },
      { to: '/police/accidents', label: 'Accident Records', icon: ClipboardList, show: true },
      {
        to: '/police/accidents/new',
        label: 'Add Accident',
        icon: FilePlus2,
        show: r === 'station_officer' || Boolean(user.permissions?.canCreate),
      },
      { to: '/police/drafts', label: 'Draft Reports', icon: FileClock, show: r === 'station_officer' || r === 'zone_officer' },
      { to: '/police/submissions', label: 'Submitted Reports', icon: Send, show: true },
      {
        to: '/police/approvals',
        label: 'Pending Approvals',
        icon: FileCheck2,
        show: r === 'district_admin' || r === 'state_admin' || r === 'zone_officer',
      },
      { to: '/police/stations', label: 'Police Stations', icon: Building2, show: r !== 'station_officer' },
      { to: '/police/areas', label: 'Chennai Areas', icon: MapPin, show: true },
      { to: '/police/compare', label: 'Compare Areas', icon: Scale, show: true },
      { to: '/police/roads', label: 'GCC Road Database', icon: Route, show: true },
      { to: '/police/analytics', label: 'Analytics', icon: BarChart3, show: true },
      { to: '/police/reports', label: 'Reports', icon: FileText, show: true },
      { to: '/police/audit', label: 'Audit History', icon: History, show: true },
      { to: '/police/users', label: 'User Management', icon: Users, show: r === 'state_admin' },
      { to: '/police/settings', label: 'Settings', icon: Settings, show: true },
    ].filter((item) => item.show);
  }, [user]);

  if (!user) return <Navigate to="/police/login" replace />;

  const activeTitle =
    sidebarItems.find((i) => location.pathname.startsWith(i.to))?.label || 'Police Command Portal';

  const districtBadge = user.adminDistrictId
    ? `${getDistrictName(user.adminDistrictId)} District`
    : 'All 38 Districts (Statewide)';

  const unitBadge = user.policeStationId
    ? getStationById(user.policeStationId)?.name
    : user.role === 'zone_officer'
    ? 'Metropolitan Police Zone'
    : 'State / District Command';

  const sidebarContent = (isMobile = false) => (
    <div
      className={`flex flex-col h-full bg-[#071B36] text-white border-r border-white/10 transition-all duration-200 ${
        !isMobile && collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2">
        <Link to="/police/dashboard" className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="w-8 h-8 shrink-0" dark />
          {(isMobile || !collapsed) && (
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">Police Portal</p>
              <p className="text-[10px] text-teal-300 truncate">TN Road Safety</p>
            </div>
          )}
        </Link>
        {isMobile && (
          <button type="button" onClick={() => setMobileOpen(false)} className="p-1 text-slate-300">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/police/accidents'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-xs'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
              title={item.label}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {(isMobile || !collapsed) && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1.5">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          {(isMobile || !collapsed) && <span>Public Website</span>}
        </Link>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/police/login');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-red-300 hover:bg-red-500/20"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(isMobile || !collapsed) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <PoliceDataContext.Provider
      value={{ records, auditLogs, notifications, loading, error, globalSearch, syncAllData }}
    >
      <div className="min-h-screen flex bg-[#F4F7FB] text-[#14213D]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block shrink-0">{sidebarContent(false)}</aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
            <div className="relative z-10 h-full">{sidebarContent(true)}</div>
          </div>
        )}

        {/* Right Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Header */}
          <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 text-[#14213D]"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 text-[#14213D] hover:bg-slate-50"
                aria-label="Collapse sidebar"
              >
                {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>

              <h1 className="font-display font-bold text-sm sm:text-base text-[#071B36] truncate">
                {activeTitle}
              </h1>
            </div>

            {/* Search Bar */}
            <div className="hidden md:block flex-1 max-w-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => {
                    setGlobalSearch(e.target.value);
                    if (e.target.value.trim() && location.pathname === '/police/dashboard') {
                      navigate('/police/accidents');
                    }
                  }}
                  placeholder="Search Accident ID or road..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-[#F4F7FB] focus:bg-white focus:border-[#2563EB] outline-none"
                />
              </div>
            </div>

            {/* Right Scope Badges + Notifications + Profile */}
            <div className="flex items-center gap-2">
              <span className="hidden xl:inline-flex px-2.5 py-1 rounded-md bg-[#eef3fa] text-[#123B70] text-[11px] font-semibold">
                {districtBadge}
              </span>
              <span className="hidden 2xl:inline-flex px-2.5 py-1 rounded-md bg-slate-100 text-[#64748B] text-[11px] font-medium max-w-[180px] truncate">
                {unitBadge}
              </span>
              {user.isDemoAccount && (
                <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold uppercase">
                  DEMO ACCOUNT
                </span>
              )}

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
                  aria-label="Police Notification Centre"
                >
                  <Bell className="w-4 h-4 text-[#14213D]" />
                  {notifications.length > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center">
                      {notifications.length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 z-50">
                    <p className="text-xs font-bold uppercase text-[#071B36] pb-2 mb-2 border-b">
                      Police Notification Centre
                    </p>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#64748B] py-4 text-center">No pending notifications.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(n.accidentRecordId ? `/police/accidents/${n.accidentRecordId}` : '/police/approvals');
                            }}
                            className="w-full text-left p-2.5 rounded-xl bg-[#F4F7FB] hover:bg-[#eef3fa] text-xs"
                          >
                            <p className="font-bold text-[#071B36] flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB]" />
                              {n.title}
                            </p>
                            <p className="text-[11px] text-[#64748B] mt-0.5">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden sm:block text-right leading-tight pl-2 border-l border-slate-200">
                <p className="text-xs font-bold text-[#071B36]">{user.fullName}</p>
                <p className="text-[10px] font-semibold text-[#0D9488]">{ROLE_LABELS[user.role]}</p>
              </div>
            </div>
          </header>

          {/* Main Content Outlet */}
          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
            {error && (
              <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-[#DC2626]">
                {error}
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>
    </PoliceDataContext.Provider>
  );
}
