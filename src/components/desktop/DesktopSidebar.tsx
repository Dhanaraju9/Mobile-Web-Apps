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
  LogOut,
  ChevronRight,
  GraduationCap,
  Palette,
  User,
  Monitor,
  Smartphone,
  LayoutGrid,
  Info,
  ClipboardList,
} from 'lucide-react';
import { AppConfig } from '../../types';

interface DesktopSidebarProps {
  activeApp: AppConfig;
  appsCount?: number;
  currentView: string;
  activeOverlay?: 'appearance' | 'settings' | 'support' | 'about' | 'generator' | 'plans' | 'checkout' | null;
  onSelectView: (view: any) => void;
  onOpenSettings: () => void;
  onOpenPracticeAppearance: () => void;
  onOpenSupport: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onOpenSubscriptions: () => void;
  onOpenGenerator?: () => void;
  onSwitchExperience: () => void;
  isAdminLoggedIn: boolean;
  onLogout: () => void;
  isLoggedIn: boolean;
}

interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  count?: number;
  activeGradient: string;
  idleBox: string;
  iconChip: string;
  badgeIdle: string;
}

export default function DesktopSidebar({
  activeApp,
  appsCount = 271,
  currentView,
  activeOverlay = null,
  onSelectView,
  onOpenSettings,
  onOpenPracticeAppearance,
  onOpenSupport,
  onOpenAdmin,
  onOpenSubscriptions,
  onOpenGenerator,
  onSwitchExperience,
  isAdminLoggedIn,
  onLogout,
  isLoggedIn,
}: DesktopSidebarProps) {
  const studyNavItems: SidebarNavItem[] = [
    {
      id: 'apps-hub',
      label: 'All Exam Apps Hub',
      icon: LayoutGrid,
      count: appsCount,
      activeGradient: 'from-[#5B21B6] via-[#4F46E5] to-[#0891B2] shadow-indigo-500/25',
      idleBox: 'bg-gradient-to-r from-[#EAE4FF] to-[#DFEEFF] border-indigo-300/90 text-indigo-950 hover:from-[#DFD6FF] hover:to-[#D1E7FF]',
      iconChip: 'bg-gradient-to-br from-[#5B21B6] to-[#0891B2] text-white',
      badgeIdle: 'bg-indigo-200/85 text-indigo-950',
    },
    {
      id: 'home',
      label: 'Dashboard & Subjects',
      icon: Home,
      badge: 'Active',
      activeGradient: 'from-[#FF5E2B] via-[#F97316] to-[#F59E0B] shadow-orange-500/25',
      idleBox: 'bg-gradient-to-r from-[#FFE5D0] to-[#FFF1DF] border-orange-200/90 text-orange-950 hover:from-[#FFD9BA] hover:to-[#FFE8CB]',
      iconChip: 'bg-gradient-to-br from-[#FF6B2B] to-[#F59E0B] text-white',
      badgeIdle: 'bg-orange-200/80 text-orange-950',
    },
    {
      id: 'syllabus',
      label: 'Syllabus Hierarchy',
      icon: Layers,
      count: activeApp.syllabus?.length || 0,
      activeGradient: 'from-[#059669] via-[#0D9488] to-[#0891B2] shadow-teal-500/25',
      idleBox: 'bg-gradient-to-r from-[#D5FAEA] to-[#DCF8F6] border-teal-200/90 text-teal-950 hover:from-[#C2F5DF] hover:to-[#CCF2F0]',
      iconChip: 'bg-gradient-to-br from-[#059669] to-[#0D9488] text-white',
      badgeIdle: 'bg-teal-200/80 text-teal-950',
    },
    {
      id: 'current-affairs',
      label: 'Current Affairs Hub',
      icon: Globe,
      badge: 'Daily',
      activeGradient: 'from-[#0284C7] via-[#0EA5E9] to-[#2563EB] shadow-sky-500/25',
      idleBox: 'bg-gradient-to-r from-[#D9F1FF] to-[#E1EBFF] border-sky-200/90 text-sky-950 hover:from-[#C7E9FF] hover:to-[#D3E2FF]',
      iconChip: 'bg-gradient-to-br from-[#0284C7] to-[#2563EB] text-white',
      badgeIdle: 'bg-sky-200/80 text-sky-950',
    },
    {
      id: 'bookmarks',
      label: 'Saved Bookmarks',
      icon: Bookmark,
      activeGradient: 'from-[#D97706] via-[#EA580C] to-[#F59E0B] shadow-amber-500/25',
      idleBox: 'bg-gradient-to-r from-[#FEF0C7] to-[#FFE8CC] border-amber-200/90 text-amber-950 hover:from-[#FDE4A6] hover:to-[#FFDCBA]',
      iconChip: 'bg-gradient-to-br from-[#D97706] to-[#EA580C] text-white',
      badgeIdle: 'bg-amber-200/80 text-amber-950',
    },
  ];

  const assessmentNavItems: SidebarNavItem[] = [
    {
      id: 'mock-tests',
      label: 'Official Mock Tests',
      icon: Sparkles,
      badge: 'Tests',
      activeGradient: 'from-[#7C3AED] via-[#6D28D9] to-[#4F46E5] shadow-violet-500/25',
      idleBox: 'bg-gradient-to-r from-[#EDE3FF] to-[#E5E8FF] border-violet-200/90 text-violet-950 hover:from-[#E2D3FF] hover:to-[#D9DEFF]',
      iconChip: 'bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-white',
      badgeIdle: 'bg-violet-200/80 text-violet-950',
    },
    {
      id: 'performance',
      label: 'Performance Analytics',
      icon: BarChart3,
      activeGradient: 'from-[#DB2777] via-[#E11D48] to-[#F43F5E] shadow-rose-500/25',
      idleBox: 'bg-gradient-to-r from-[#FCE1F0] to-[#FFE4EA] border-pink-200/90 text-rose-950 hover:from-[#F9D0E7] hover:to-[#FFD6DF]',
      iconChip: 'bg-gradient-to-br from-[#DB2777] to-[#E11D48] text-white',
      badgeIdle: 'bg-pink-200/80 text-rose-950',
    },
    {
      id: 'leaderboard',
      label: 'Rankings & Leaderboard',
      icon: Award,
      activeGradient: 'from-[#4338CA] via-[#3B82F6] to-[#0891B2] shadow-indigo-500/25',
      idleBox: 'bg-gradient-to-r from-[#E0E6FF] to-[#D9F4FA] border-indigo-200/90 text-indigo-950 hover:from-[#D2DBFF] hover:to-[#CBEBF5]',
      iconChip: 'bg-gradient-to-br from-[#4338CA] to-[#0891B2] text-white',
      badgeIdle: 'bg-indigo-200/80 text-indigo-950',
    },
  ];

  const renderNavItemButton = (item: SidebarNavItem) => {
    const Icon = item.icon;
    const isActive = !activeOverlay && currentView === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectView(item.id)}
        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl border font-bold text-xs transition-all cursor-pointer group ${
          isActive
            ? `bg-gradient-to-r ${item.activeGradient} text-white border-transparent shadow-md scale-[1.01]`
            : `${item.idleBox} shadow-2xs`
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${
              isActive ? 'bg-white/25 text-white' : item.iconChip
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
          </span>
          <span className="truncate whitespace-nowrap">{item.label}</span>
        </div>

        {item.badge && (
          <span
            className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shrink-0 whitespace-nowrap ${
              isActive ? 'bg-white/25 text-white' : item.badgeIdle
            }`}
          >
            {item.badge}
          </span>
        )}
        {item.count !== undefined && (
          <span
            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md shrink-0 tabular-nums ${
              isActive ? 'bg-white/25 text-white' : item.badgeIdle
            }`}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="w-64 xl:w-[264px] shrink-0 bg-gradient-to-b from-[#FFEAD6] via-[#F7E5FF] to-[#DCF3FF] border-r-2 border-orange-200/80 flex flex-col h-screen sticky top-0 overflow-y-auto z-50 select-none shadow-lg">
      {/* Brand Header — Vibrant Sunset Orange to Berry Violet Spectrum */}
      <div className="p-4 border-b border-white/25 bg-gradient-to-r from-[#FF5E2B] via-[#E11D48] to-[#6D28D9] text-white flex items-center justify-between gap-3 shadow-md shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-md border-2 border-white/35 shrink-0"
            style={{ backgroundColor: activeApp.accentColor || '#EA580C' }}
          >
            {activeApp.name.substring(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-100 block truncate">
              Premium Learning Arena
            </span>
            <h1 className="text-sm font-black text-white truncate leading-tight" title={activeApp.name}>
              {activeApp.name}
            </h1>
          </div>
        </div>
      </div>

      {/* Category-Ordered Navigation */}
      <div className="flex-1 py-3.5 px-2.5 space-y-4 overflow-y-auto">
        {/* CATEGORY 1: STUDY & PRACTICE */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-black uppercase tracking-wider text-rose-900/75 flex items-center justify-between">
            <span>Study &amp; Practice</span>
            <span className="px-1.5 py-0.5 rounded bg-white/70 text-[9px] font-extrabold text-orange-900 border border-orange-200/70">
              {studyNavItems.length} Hubs
            </span>
          </div>
          <nav className="space-y-1.5">
            {studyNavItems.map(renderNavItemButton)}
          </nav>
        </div>

        {/* CATEGORY 2: EXAMS & ANALYTICS */}
        <div>
          <div className="px-2 pb-1.5 text-[10px] font-black uppercase tracking-wider text-indigo-900/75 flex items-center justify-between">
            <span>Exams &amp; Analytics</span>
            <span className="px-1.5 py-0.5 rounded bg-white/70 text-[9px] font-extrabold text-indigo-900 border border-indigo-200/70">
              {onOpenGenerator ? assessmentNavItems.length + 1 : assessmentNavItems.length} Tools
            </span>
          </div>
          <nav className="space-y-1.5">
            {renderNavItemButton(assessmentNavItems[0])}

            {onOpenGenerator && (
              <button
                type="button"
                onClick={onOpenGenerator}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl border font-bold text-xs transition-all shadow-2xs cursor-pointer group ${
                  activeOverlay === 'generator'
                    ? 'bg-gradient-to-r from-[#FF5E2B] via-[#E11D48] to-[#9333EA] text-white border-transparent shadow-md'
                    : 'bg-gradient-to-r from-[#FFE2D1] via-[#FFDDF0] to-[#E8DEFF] border-rose-300/90 text-rose-950 hover:brightness-97'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`p-1.5 rounded-lg shrink-0 ${
                      activeOverlay === 'generator'
                        ? 'bg-white/25 text-white'
                        : 'bg-gradient-to-br from-[#F97316] to-[#E11D48] text-white shadow-2xs'
                    }`}
                  >
                    <GraduationCap className="w-4 h-4" />
                  </div>
                  <div className="text-left min-w-0">
                    <div className="text-[11px] font-black truncate">Custom Mock Generator</div>
                    <div
                      className={`text-[10px] font-semibold truncate ${
                        activeOverlay === 'generator' ? 'text-white/85' : 'text-rose-800/80'
                      }`}
                    >
                      Build custom exam blueprints
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
              </button>
            )}

            {assessmentNavItems.slice(1).map(renderNavItemButton)}
          </nav>
        </div>

        {/* CATEGORY 3: ACCOUNT & PLANS */}
        <div className="space-y-1.5">
          <div className="px-2 pb-0.5 text-[10px] font-black uppercase tracking-wider text-amber-900/80 flex items-center justify-between">
            <span>Account &amp; Plans</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectView('profile')}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl border font-bold text-xs transition-all cursor-pointer group ${
              !activeOverlay && currentView === 'profile'
                ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-md scale-[1.01]'
                : 'bg-gradient-to-r from-[#DCF0FF] to-[#E2EAFF] border-sky-200/90 text-sky-950 hover:brightness-97 shadow-2xs'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${
                  !activeOverlay && currentView === 'profile'
                    ? 'bg-white/25 text-white'
                    : 'bg-gradient-to-br from-[#0284C7] to-[#2563EB] text-white'
                }`}
              >
                <User className="w-3.5 h-3.5 shrink-0" />
              </span>
              <span className="truncate whitespace-nowrap">My Profile &amp; Goals</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onOpenSubscriptions}
            className={`w-full flex items-center justify-between p-2.5 rounded-xl border font-bold text-xs transition-all shadow-2xs cursor-pointer group ${
              activeOverlay === 'plans' || activeOverlay === 'checkout'
                ? 'bg-gradient-to-r from-[#D97706] via-[#EA580C] to-[#F59E0B] text-white border-transparent shadow-md'
                : 'bg-gradient-to-br from-[#FEF0B8] via-[#FFE7A3] to-[#FFD699] border-amber-300 text-amber-950 hover:brightness-97'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`p-1.5 rounded-lg shrink-0 ${
                  activeOverlay === 'plans' || activeOverlay === 'checkout'
                    ? 'bg-white/25 text-white'
                    : 'bg-gradient-to-br from-[#D97706] to-[#B45309] text-white shadow-2xs'
                }`}
              >
                <CreditCard className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <div className="text-[11px] font-black truncate">Unlimited Test Pass</div>
                <div
                  className={`text-[10px] font-semibold truncate ${
                    activeOverlay === 'plans' || activeOverlay === 'checkout' ? 'text-white/85' : 'text-amber-800'
                  }`}
                >
                  Plans &amp; Payment Options
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isAdminLoggedIn
                ? 'bg-gradient-to-r from-[#7C3AED] to-[#4338CA] text-white border-transparent shadow-sm'
                : 'bg-gradient-to-r from-[#EDE9FE] to-[#F3E8FF] border-violet-200/90 text-violet-950 hover:brightness-97'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  isAdminLoggedIn
                    ? 'bg-white/25 text-white'
                    : 'bg-gradient-to-br from-[#7C3AED] to-[#4338CA] text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
              </span>
              <span className="truncate">Admin Studio</span>
            </div>
            {isAdminLoggedIn && (
              <span className="text-[9px] bg-white/25 text-white px-1.5 py-0.5 rounded font-black shrink-0">
                Active
              </span>
            )}
          </button>
        </div>

        {/* CATEGORY 4: EXPERIENCE & PREFERENCES (Includes Restored Dual Experience UI Switch) */}
        <div className="space-y-1.5 pt-2 border-t border-purple-200/80">
          <div className="px-2 pb-0.5 text-[10px] font-black uppercase tracking-wider text-purple-900/75">
            Experience &amp; Preferences
          </div>

          {/* Restored Dual Experience UI Switch */}
          <div className="p-2 rounded-2xl border border-cyan-300/90 bg-gradient-to-r from-[#D7F7FF] via-[#E1ECFF] to-[#DFFAEE] shadow-xs space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-950">
                Dual Experience UI
              </span>
              <span className="text-[9px] font-extrabold text-cyan-800 bg-white/80 px-1.5 py-0.5 rounded border border-cyan-200">
                Desktop Active
              </span>
            </div>
            <button
              type="button"
              onClick={onSwitchExperience}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-cyan-200 text-cyan-950 text-xs font-bold transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#0284C7] to-[#0D9488] text-white flex items-center justify-center shrink-0">
                  <Monitor className="w-3.5 h-3.5" />
                </span>
                <div className="text-left min-w-0">
                  <div className="text-[11px] font-black text-cyan-950 truncate leading-tight">
                    Desktop Workspace
                  </div>
                  <div className="text-[9px] font-semibold text-cyan-800 truncate leading-tight">
                    Switch to Mobile/Tablet
                  </div>
                </div>
              </div>
              <Smartphone className="w-4 h-4 text-teal-700 shrink-0 group-hover:scale-105 transition-transform" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenPracticeAppearance}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              activeOverlay === 'appearance'
                ? 'bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white border-transparent shadow-sm'
                : 'bg-gradient-to-r from-[#F5E4FF] to-[#FCE7F3] border-purple-200/90 text-purple-950 hover:brightness-97'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                activeOverlay === 'appearance'
                  ? 'bg-white/25 text-white'
                  : 'bg-gradient-to-br from-[#9333EA] to-[#EC4899] text-white'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
            </span>
            <span className="truncate">Practice Appearance</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              activeOverlay === 'settings'
                ? 'bg-gradient-to-r from-[#4F46E5] to-[#2563EB] text-white border-transparent shadow-sm'
                : 'bg-gradient-to-r from-[#E4E8FF] to-[#DCF0FF] border-indigo-200/90 text-indigo-950 hover:brightness-97'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                activeOverlay === 'settings'
                  ? 'bg-white/25 text-white'
                  : 'bg-gradient-to-br from-[#4F46E5] to-[#2563EB] text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </span>
            <span className="truncate">Settings &amp; Fonts</span>
          </button>

          <button
            type="button"
            onClick={onOpenSupport}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              activeOverlay === 'support'
                ? 'bg-gradient-to-r from-[#0D9488] to-[#0284C7] text-white border-transparent shadow-sm'
                : 'bg-gradient-to-r from-[#D8FAF1] to-[#DCF2FF] border-teal-200/90 text-teal-950 hover:brightness-97'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                activeOverlay === 'support'
                  ? 'bg-white/25 text-white'
                  : 'bg-gradient-to-br from-[#0D9488] to-[#0284C7] text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </span>
            <span className="truncate">Help &amp; Support Center</span>
          </button>

          {isLoggedIn && (
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-rose-200/90 bg-gradient-to-r from-[#FFE5E9] to-[#FFECE5] text-xs font-bold text-rose-800 hover:brightness-97 transition-all cursor-pointer mt-1"
            >
              <LogOut className="w-4 h-4 shrink-0 text-rose-600" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
