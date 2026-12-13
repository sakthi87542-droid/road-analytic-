import React, { useState } from 'react';
import { Bell, LogOut, Menu, Search, ShieldAlert, User } from 'lucide-react';
import { getDistrictName, getStationById } from '../data/tamilNaduHierarchy';
import { ROLE_LABELS } from '../data/demoUsers';

export default function TopBar({
  user,
  authMode,
  globalSearch,
  onGlobalSearchChange,
  onOpenMobileMenu,
  onLogout,
  notifications = [],
  onSelectTab,
}) {
  const [notifOpen, setNotifOpen] = useState(false);

  const scopeLabel =
    user.role === 'state_admin'
      ? 'Tamil Nadu State (All 38 Districts)'
      : user.role === 'district_admin'
      ? `${getDistrictName(user.adminDistrictId)} District`
      : `${getStationById(user.policeStationId)?.name || 'Assigned Station'} (${getDistrictName(
          user.adminDistrictId
        )})`;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Mobile toggle + Scope Pill */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex items-center gap-2 min-w-0">
            <span className="px-2.5 py-1 rounded-md bg-navy-50 text-navy-800 border border-navy-200 text-xs font-semibold truncate max-w-xs">
              Scope: {scopeLabel}
            </span>
            {user.isDemoAccount && (
              <span className="px-2 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-300 text-[11px] font-bold uppercase tracking-wide">
                DEMO ACCOUNT
              </span>
            )}
            <span className="hidden xl:inline-flex px-2 py-1 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
              {authMode === 'supabase' ? 'Live Supabase DB' : 'Demo Dataset'}
            </span>
          </div>
        </div>

        {/* Center: Global Search Bar */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="Search Accident ID, location, station, officer..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 outline-none"
            />
          </div>
        </div>

        {/* Right: Notifications + Profile + Logout */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((o) => !o)}
              className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 p-3 z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-navy-900 uppercase tracking-wider">
                    Monitoring Alerts
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">No active alerts in your scope.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onSelectTab('records');
                        }}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 border border-slate-100 transition flex items-start gap-2"
                      >
                        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{n.detail}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="hidden md:flex items-center gap-2.5 pl-2 border-l border-slate-200">
            <div className="h-8 w-8 rounded-full bg-navy-900 text-white flex items-center justify-center text-xs font-bold">
              <User className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <p className="text-xs font-semibold text-slate-800">{user.fullName}</p>
              <p className="text-[11px] text-slate-500">{ROLE_LABELS[user.role]}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
