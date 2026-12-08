import React from 'react';
import { 
  Home, 
  Layers, 
  Sparkles, 
  Globe, 
  BarChart3, 
  Bookmark, 
  Award, 
  CreditCard, 
  Settings, 
  HelpCircle, 
  ShieldCheck, 
  Smartphone, 
  LogOut,
  ChevronRight,
  GraduationCap,
  Palette,
  Monitor
} from 'lucide-react';
import { AppConfig } from '../../types';

interface DesktopSidebarProps {
  activeApp: AppConfig;
  currentView: string;
  onSelectView: (view: any) => void;
  onOpenSettings: () => void;
  onOpenPracticeAppearance: () => void;
  onOpenSupport: () => void;
  onOpenAdmin: () => void;
  onOpenSubscriptions: () => void;
  onSwitchExperience: () => void;
  isAdminLoggedIn: boolean;
  onLogout: () => void;
  isLoggedIn: boolean;
}

export default function DesktopSidebar({
  activeApp,
  currentView,
  onSelectView,
  onOpenSettings,
  onOpenPracticeAppearance,
  onOpenSupport,
  onOpenAdmin,
  onOpenSubscriptions,
  onSwitchExperience,
  isAdminLoggedIn,
  onLogout,
  isLoggedIn,
}: DesktopSidebarProps) {
  const navItems = [
    { id: 'home', label: 'Dashboard & Subjects', icon: Home, badge: 'Main' },
    { id: 'syllabus', label: 'Syllabus Hierarchy', icon: Layers, count: activeApp.syllabus?.length || 0 },
    { id: 'mock-tests', label: 'Official Mock Tests', icon: Sparkles, badge: 'Tests' },
    { id: 'current-affairs', label: 'Current Affairs Hub', icon: Globe, badge: 'Monthly' },
    { id: 'performance', label: 'Performance Analytics', icon: BarChart3 },
    { id: 'bookmarks', label: 'Saved Bookmarks', icon: Bookmark },
    { id: 'leaderboard', label: 'Rankings & Leaderboard', icon: Award },
  ];

  return (
    <aside className="w-64 xl:w-[264px] shrink-0 bg-gradient-to-b from-[#F3F4FE] via-[#F8F9FF] to-[#EFF3FC] border-r border-indigo-200/80 flex flex-col h-screen sticky top-0 overflow-y-auto z-30 select-none shadow-xs">
      {/* Brand Header */}
      <div className="p-5 border-b border-indigo-200/70 bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-md border border-white/20 shrink-0"
            style={{ backgroundColor: activeApp.accentColor || '#6366F1' }}
          >
            {activeApp.name.substring(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-black uppercase tracking-widest text-indigo-300 block truncate">
              Learning Academy
            </span>
            <h1 className="text-sm font-black text-white truncate leading-tight" title={activeApp.name}>
              {activeApp.name}
            </h1>
          </div>
        </div>
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 py-4 px-3 space-y-6 overflow-y-auto">
        <div>
          <div className="px-3 pb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Navigation Arena
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer group ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-sm'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-indigo-100/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-indigo-600 group-hover:text-indigo-700'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge && (
                    <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                  {item.count !== undefined && (
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-700'
                    }`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Membership & Subscriptions */}
        <div>
          <div className="px-3 pb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Pass & Upgrades
          </div>
          <button
            type="button"
            onClick={onOpenSubscriptions}
            className="w-full flex items-center justify-between p-3 rounded-2xl bg-gradient-to-br from-[#FEF3C7] via-[#FFFBEB] to-[#FDE68A] border border-amber-300 text-amber-950 font-bold text-xs transition-all hover:brightness-105 shadow-2xs cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-amber-400/30 text-amber-900">
                <CreditCard className="w-4 h-4" />
              </div>
              <div className="text-left">
                <div className="text-[11px] font-black text-amber-950">Unlimited Test Pass</div>
                <div className="text-[10px] text-amber-800 font-medium">View Pricing & Plans</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-amber-700 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Experience Switcher Card */}
        <div>
          <div className="px-3 pb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Dual Experience UI
          </div>
          <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50 via-purple-50 to-teal-50 border border-indigo-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-indigo-900 uppercase tracking-wide flex items-center gap-1.5">
                <Monitor className="w-3.5 h-3.5 text-indigo-600" />
                Desktop Workspace
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-snug">
              Optimized for monitors and laptops with multi-column views.
            </p>
            <button
              type="button"
              onClick={onSwitchExperience}
              className="w-full py-1.5 px-2.5 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold text-xs transition-all shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-teal-600" />
              <span>Switch to Mobile/Tablet</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer System Utilities */}
      <div className="p-3 border-t border-indigo-200/80 bg-white/70 space-y-1 shrink-0">
        <button
          type="button"
          onClick={onOpenPracticeAppearance}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-indigo-100/70 transition-colors cursor-pointer"
        >
          <Palette className="w-4 h-4 text-purple-600" />
          <span>Practice Appearance</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-indigo-100/70 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4 text-indigo-600" />
          <span>Settings & Fonts</span>
        </button>

        <button
          type="button"
          onClick={onOpenSupport}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-indigo-100/70 transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-teal-600" />
          <span>Help & Support Center</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            isAdminLoggedIn
              ? 'bg-purple-100/80 text-purple-900 border border-purple-200'
              : 'text-slate-700 hover:text-slate-900 hover:bg-indigo-100/70'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-purple-600" />
            <span>Admin Studio</span>
          </div>
          {isAdminLoggedIn && (
            <span className="text-[9px] bg-purple-600 text-white px-1.5 py-0.2 rounded font-black">
              Active
            </span>
          )}
        </button>

        {isLoggedIn && (
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer pt-2 border-t border-slate-200/80 mt-1"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        )}
      </div>
    </aside>
  );
}
