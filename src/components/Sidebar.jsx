import React from 'react';
import {
  BarChart3,
  Building2,
  ClipboardList,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  MapPin,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { ROLE_LABELS } from '../data/demoUsers';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, roles: ['state_admin', 'district_admin', 'station_officer'] },
  { id: 'records', label: 'Accident Records', icon: ClipboardList, roles: ['state_admin', 'district_admin', 'station_officer'] },
  { id: 'add-accident', label: 'Add Accident', icon: FilePlus2, roles: ['state_admin', 'district_admin', 'station_officer'] },
  { id: 'district-analysis', label: 'District Analysis', icon: MapPin, roles: ['state_admin', 'district_admin'] },
  { id: 'stations', label: 'Police Stations', icon: Building2, roles: ['state_admin', 'district_admin'] },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, roles: ['state_admin', 'district_admin', 'station_officer'] },
  { id: 'reports', label: 'Reports', icon: FileText, roles: ['state_admin', 'district_admin', 'station_officer'] },
  { id: 'audit', label: 'Audit History', icon: History, roles: ['state_admin', 'district_admin', 'station_officer'] },
  { id: 'users', label: 'User Management', icon: Users, roles: ['state_admin'] },
  { id: 'settings', label: 'Settings', icon: Settings, roles: ['state_admin', 'district_admin', 'station_officer'] },
];

export default function Sidebar({ user, activeTab, onSelectTab, mobileOpen, onCloseMobile }) {
  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const sidebarBody = (
    <div className="flex flex-col h-full bg-navy-950 text-white w-64 border-r border-navy-800">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-navy-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-navy-800 border border-navy-600 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm leading-tight text-white truncate">TN RoadWatch</p>
            <p className="text-[11px] text-navy-300 truncate">Police Traffic Monitoring</p>
          </div>
        </div>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden text-navy-300 hover:text-white p-1"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Role Badge */}
      <div className="px-4 py-3 border-b border-navy-800/80 bg-navy-900/50">
        <span className="text-[10px] uppercase tracking-wider font-semibold text-navy-300 block">
          Active Access Level
        </span>
        <span className="text-xs font-semibold text-amber-300 block mt-0.5">
          {ROLE_LABELS[user.role]}
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive
                  ? 'bg-white text-navy-950 shadow-sm font-semibold'
                  : 'text-navy-200 hover:bg-navy-800/80 hover:text-white'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-navy-900' : 'text-navy-300'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer Note */}
      <div className="p-4 border-t border-navy-800 text-[11px] text-navy-300">
        <p className="font-medium text-navy-200">Tamil Nadu State Portal</p>
        <p className="mt-0.5">38 Districts &bull; RLS Secured</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarBody}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
