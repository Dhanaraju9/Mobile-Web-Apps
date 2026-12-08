import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Sparkles,
  Star,
  Clock,
  Crown,
  CheckCircle2,
  Globe,
  Building2,
  MapPin,
  Languages,
  ArrowRight,
  Lock,
  Filter,
  X,
  Compass,
  BookOpen,
  Shield,
  Train,
  Landmark,
  GraduationCap,
  Trees,
  Briefcase,
  Award,
} from 'lucide-react';
import { AppConfig } from '../../types';
import { getSupportedLanguagesForApp } from '../../lib/examLanguages';
import {
  getActiveAppSubscription,
  getAllActiveSubscribedAppIds,
  getFavoriteAppIds,
  getRecentAppIds,
  toggleFavoriteAppId,
  normalizeSubscriptionAppId,
  SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT,
} from '../../lib/subscriptionAccess';

interface DesktopAppsMarketplaceProps {
  apps: AppConfig[];
  activeApp: AppConfig;
  onSelectApp: (appId: string) => void;
  onOpenSubscriptionsForApp: (appId: string) => void;
  currentUserEmail?: string;
  currentUserUid?: string;
}

type MarketplaceScope = 'all' | 'central' | 'state' | 'subscribed' | 'favorites' | 'recent';

interface CategoryVisual {
  label: string;
  cardSurface: string;
  border: string;
  headerGrad: string;
  iconBg: string;
  badge: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  'State PSC': {
    label: 'State PSC',
    cardSurface: 'bg-gradient-to-br from-[#F4F0FF] via-[#FAF7FF] to-[#EEF2FF]',
    border: 'border-indigo-200/90 hover:border-indigo-400',
    headerGrad: 'from-[#4F46E5] via-[#6366F1] to-[#7C3AED]',
    iconBg: 'bg-gradient-to-br from-[#4F46E5] to-[#7C3AED]',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    Icon: Landmark,
  },
  UPSC: {
    label: 'UPSC',
    cardSurface: 'bg-gradient-to-br from-[#F6EEFF] via-[#FDF5FF] to-[#FCEBF6]',
    border: 'border-purple-200/90 hover:border-purple-400',
    headerGrad: 'from-[#6D28D9] via-[#7C3AED] to-[#A21CAF]',
    iconBg: 'bg-gradient-to-br from-[#6D28D9] to-[#9333EA]',
    badge: 'bg-purple-100 text-purple-900 border-purple-200',
    Icon: Award,
  },
  SSC: {
    label: 'SSC',
    cardSurface: 'bg-gradient-to-br from-[#E9FBF3] via-[#F2FDF8] to-[#E6FAF8]',
    border: 'border-emerald-200/90 hover:border-emerald-400',
    headerGrad: 'from-[#059669] via-[#0D9488] to-[#0891B2]',
    iconBg: 'bg-gradient-to-br from-[#059669] to-[#0D9488]',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    Icon: Briefcase,
  },
  Banking: {
    label: 'Banking',
    cardSurface: 'bg-gradient-to-br from-[#E8F7FE] via-[#F1FAFF] to-[#E5F2FF]',
    border: 'border-cyan-200/90 hover:border-cyan-400',
    headerGrad: 'from-[#0284C7] via-[#0891B2] to-[#0E7490]',
    iconBg: 'bg-gradient-to-br from-[#0284C7] to-[#0891B2]',
    badge: 'bg-cyan-100 text-cyan-900 border-cyan-200',
    Icon: Building2,
  },
  Railways: {
    label: 'Railways',
    cardSurface: 'bg-gradient-to-br from-[#FFF0F3] via-[#FFF6F7] to-[#FFEBE6]',
    border: 'border-rose-200/90 hover:border-rose-400',
    headerGrad: 'from-[#E11D48] via-[#F43F5E] to-[#EA580C]',
    iconBg: 'bg-gradient-to-br from-[#E11D48] to-[#EA580C]',
    badge: 'bg-rose-100 text-rose-900 border-rose-200',
    Icon: Train,
  },
  Police: {
    label: 'Police',
    cardSurface: 'bg-gradient-to-br from-[#EAF2FF] via-[#F2F7FF] to-[#E8ECFF]',
    border: 'border-blue-200/90 hover:border-blue-400',
    headerGrad: 'from-[#1D4ED8] via-[#2563EB] to-[#0284C7]',
    iconBg: 'bg-gradient-to-br from-[#1D4ED8] to-[#2563EB]',
    badge: 'bg-blue-100 text-blue-900 border-blue-200',
    Icon: Shield,
  },
  Teaching: {
    label: 'Teaching',
    cardSurface: 'bg-gradient-to-br from-[#FFF7E2] via-[#FFFBF0] to-[#FFEFD6]',
    border: 'border-amber-200/90 hover:border-amber-400',
    headerGrad: 'from-[#D97706] via-[#EA580C] to-[#F59E0B]',
    iconBg: 'bg-gradient-to-br from-[#D97706] to-[#EA580C]',
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
    Icon: GraduationCap,
  },
  Defence: {
    label: 'Defence',
    cardSurface: 'bg-gradient-to-br from-[#EEF2FA] via-[#F5F7FC] to-[#E9EEF7]',
    border: 'border-slate-300/90 hover:border-indigo-400',
    headerGrad: 'from-[#334155] via-[#475569] to-[#4338CA]',
    iconBg: 'bg-gradient-to-br from-[#334155] to-[#4338CA]',
    badge: 'bg-slate-200/80 text-slate-900 border-slate-300',
    Icon: Shield,
  },
  Forest: {
    label: 'Forest',
    cardSurface: 'bg-gradient-to-br from-[#EBFAEE] via-[#F4FDF6] to-[#E6F7EB]',
    border: 'border-green-200/90 hover:border-green-400',
    headerGrad: 'from-[#15803D] via-[#16A34A] to-[#0D9488]',
    iconBg: 'bg-gradient-to-br from-[#15803D] to-[#0D9488]',
    badge: 'bg-green-100 text-green-900 border-green-200',
    Icon: Trees,
  },
  Central: {
    label: 'Central',
    cardSurface: 'bg-gradient-to-br from-[#F3EEFF] via-[#FAF6FF] to-[#EBF5FF]',
    border: 'border-violet-200/90 hover:border-violet-400',
    headerGrad: 'from-[#5B21B6] via-[#4F46E5] to-[#0284C7]',
    iconBg: 'bg-gradient-to-br from-[#5B21B6] to-[#4F46E5]',
    badge: 'bg-violet-100 text-violet-900 border-violet-200',
    Icon: Globe,
  },
};

function getCategoryVisual(category?: string): CategoryVisual {
  return CATEGORY_VISUALS[category || ''] || CATEGORY_VISUALS['State PSC'];
}

function isCentralApp(app: AppConfig): boolean {
  const jur = (app.jurisdiction || '').toLowerCase();
  const cat = (app.examCategory || '').toLowerCase();
  return (
    jur === 'central' ||
    app.id.startsWith('central-') ||
    ['upsc', 'ssc', 'banking', 'railways', 'defence', 'central'].includes(cat)
  );
}

export default function DesktopAppsMarketplace({
  apps,
  activeApp,
  onSelectApp,
  onOpenSubscriptionsForApp,
  currentUserEmail,
  currentUserUid,
}: DesktopAppsMarketplaceProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [scope, setScope] = useState<MarketplaceScope>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedState, setSelectedState] = useState<string>('All');
  const [selectedLanguageFilter, setSelectedLanguageFilter] = useState<string>('All');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => getFavoriteAppIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => getRecentAppIds());
  const [entitlementTick, setEntitlementTick] = useState(0);
  const [groupBySection, setGroupBySection] = useState<boolean>(true);
  const [visibleLimit, setVisibleLimit] = useState<number>(60);

  useEffect(() => {
    const refresh = () => {
      setEntitlementTick((t) => t + 1);
      setFavoriteIds(getFavoriteAppIds());
      setRecentIds(getRecentAppIds());
    };
    window.addEventListener(SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(SUBSCRIPTION_ENTITLEMENTS_UPDATED_EVENT, refresh);
  }, []);

  const activeSubscribedSet = useMemo(() => {
    void entitlementTick;
    return new Set(getAllActiveSubscribedAppIds(currentUserUid, currentUserEmail));
  }, [entitlementTick, currentUserUid, currentUserEmail]);

  const activeNormalizedId = normalizeSubscriptionAppId(activeApp?.id);

  // Build dynamic filter options from actual apps registry
  const categoriesWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    apps.forEach((a) => {
      const cat = a.examCategory || 'State PSC';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    const ordered = [
      'State PSC',
      'Police',
      'Teaching',
      'SSC',
      'UPSC',
      'Banking',
      'Railways',
      'Defence',
      'Forest',
      'Central',
    ];
    const result: Array<{ name: string; count: number }> = [{ name: 'All', count: apps.length }];
    ordered.forEach((c) => {
      const n = counts.get(c);
      if (n) {
        result.push({ name: c, count: n });
        counts.delete(c);
      }
    });
    counts.forEach((count, name) => result.push({ name, count }));
    return result;
  }, [apps]);

  const statesList = useMemo(() => {
    const set = new Set<string>();
    apps.forEach((a) => {
      if (!isCentralApp(a)) {
        const j = a.jurisdiction || a.stateName || '';
        if (j && j.toLowerCase() !== 'central') set.add(j);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [apps]);

  const languagesList = useMemo(() => {
    const map = new Map<string, { code: string; name: string; nativeName: string }>();
    apps.forEach((a) => {
      getSupportedLanguagesForApp(a).forEach((l) => {
        if (!map.has(l.code)) {
          map.set(l.code, { code: l.code, name: l.name, nativeName: l.nativeName });
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [apps]);

  const centralCount = useMemo(() => apps.filter(isCentralApp).length, [apps]);
  const stateCount = apps.length - centralCount;

  // Filtered applications across all criteria
  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const favSet = new Set(favoriteIds);
    const recOrder = new Map(recentIds.map((id, idx) => [id, idx]));

    const list = apps.filter((app) => {
      if (app.isActive === false) return false;
      const normId = normalizeSubscriptionAppId(app.id);

      if (scope === 'central' && !isCentralApp(app)) return false;
      if (scope === 'state' && isCentralApp(app)) return false;
      if (scope === 'subscribed' && !activeSubscribedSet.has(normId)) return false;
      if (scope === 'favorites' && !favSet.has(normId)) return false;
      if (scope === 'recent' && !recOrder.has(normId)) return false;

      if (selectedCategory !== 'All' && (app.examCategory || 'State PSC') !== selectedCategory) {
        return false;
      }

      if (selectedState !== 'All') {
        const jur = app.jurisdiction || app.stateName || '';
        if (jur !== selectedState) return false;
      }

      if (selectedLanguageFilter !== 'All') {
        const langs = getSupportedLanguagesForApp(app);
        if (!langs.some((l) => l.code === selectedLanguageFilter)) return false;
      }

      if (q) {
        const langs = getSupportedLanguagesForApp(app);
        const langStr = langs.map((l) => `${l.name} ${l.nativeName} ${l.code}`).join(' ').toLowerCase();
        const haystack = [
          app.name,
          app.id,
          app.examCategory || '',
          app.jurisdiction || '',
          app.stateName || '',
          isCentralApp(app) ? 'central government national' : 'state government',
          langStr,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }

      return true;
    });

    if (scope === 'recent') {
      list.sort(
        (a, b) =>
          (recOrder.get(normalizeSubscriptionAppId(a.id)) ?? 999) -
          (recOrder.get(normalizeSubscriptionAppId(b.id)) ?? 999)
      );
    }

    return list;
  }, [
    apps,
    searchQuery,
    scope,
    selectedCategory,
    selectedState,
    selectedLanguageFilter,
    favoriteIds,
    recentIds,
    activeSubscribedSet,
  ]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleLimit(60);
  }, [searchQuery, scope, selectedCategory, selectedState, selectedLanguageFilter]);

  const handleToggleFavorite = (e: React.MouseEvent, appId: string) => {
    e.stopPropagation();
    const updated = toggleFavoriteAppId(appId);
    setFavoriteIds(updated);
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    scope !== 'all' ||
    selectedCategory !== 'All' ||
    selectedState !== 'All' ||
    selectedLanguageFilter !== 'All';

  const clearAllFilters = () => {
    setSearchQuery('');
    setScope('all');
    setSelectedCategory('All');
    setSelectedState('All');
    setSelectedLanguageFilter('All');
  };

  // Grouped view when browsing broadly
  const groupedSections = useMemo(() => {
    const centralApps: AppConfig[] = [];
    const byState = new Map<string, AppConfig[]>();

    filteredApps.forEach((app) => {
      if (isCentralApp(app)) {
        centralApps.push(app);
      } else {
        const st = app.jurisdiction || app.stateName || 'Other States';
        const list = byState.get(st) || [];
        list.push(app);
        byState.set(st, list);
      }
    });

    const stateSections = Array.from(byState.entries()).sort(([a], [b]) => {
      if (a === 'Andhra Pradesh') return -1;
      if (b === 'Andhra Pradesh') return 1;
      if (a === 'Telangana') return -1;
      if (b === 'Telangana') return 1;
      return a.localeCompare(b);
    });

    return { centralApps, stateSections };
  }, [filteredApps]);

  const renderAppCard = (app: AppConfig) => {
    const normId = normalizeSubscriptionAppId(app.id);
    const isCurrent = normId === activeNormalizedId;
    const activeSub = getActiveAppSubscription(app.id, currentUserUid, currentUserEmail);
    const isSubscribed = Boolean(activeSub);
    const isFav = favoriteIds.includes(normId);
    const langs = getSupportedLanguagesForApp(app);
    const visual = getCategoryVisual(app.examCategory);
    const CatIcon = visual.Icon;
    const isCentral = isCentralApp(app);

    return (
      <div
        key={app.id}
        onClick={() => onSelectApp(app.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectApp(app.id);
          }
        }}
        className={`group relative rounded-2xl border-2 ${
          isCurrent
            ? 'border-indigo-600 ring-2 ring-indigo-400/40 shadow-lg shadow-indigo-500/15'
            : `${visual.border} shadow-sm hover:shadow-lg`
        } ${visual.cardSurface} p-4 flex flex-col justify-between gap-3.5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer`}
      >
        {/* Top Row: Icon, Name, Favorite, Status */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl ${visual.iconBg} text-white flex items-center justify-center shadow-md shrink-0 group-hover:scale-105 transition-transform`}
                style={app.accentColor ? { backgroundColor: app.accentColor } : undefined}
              >
                <CatIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${visual.badge}`}>
                    {app.examCategory || 'Exam'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/80 text-slate-700 border border-slate-200/80 inline-flex items-center gap-1">
                    {isCentral ? <Building2 className="w-2.5 h-2.5 text-indigo-600" /> : <MapPin className="w-2.5 h-2.5 text-teal-600" />}
                    <span className="truncate max-w-[110px]">{isCentral ? 'Central Govt' : app.jurisdiction || 'State'}</span>
                  </span>
                </div>
                <h3
                  className="text-sm font-black text-slate-900 leading-snug mt-1.5 line-clamp-2 group-hover:text-indigo-800 transition-colors"
                  title={app.name}
                >
                  {app.name}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => handleToggleFavorite(e, app.id)}
              className={`p-1.5 rounded-lg border transition-all cursor-pointer shrink-0 ${
                isFav
                  ? 'bg-amber-100 border-amber-300 text-amber-600 shadow-2xs'
                  : 'bg-white/75 border-slate-200/80 text-slate-400 hover:text-amber-500 hover:border-amber-200'
              }`}
              title={isFav ? 'Remove from Favorites' : 'Add to Favorites'}
              aria-label={isFav ? 'Remove from Favorites' : 'Add to Favorites'}
            >
              <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500' : ''}`} />
            </button>
          </div>

          {/* Supported Languages Row */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500">
              <Languages className="w-3 h-3 text-indigo-500" />
            </span>
            {langs.map((l) => (
              <span
                key={l.code}
                className="px-2 py-0.5 rounded-md bg-white/85 border border-slate-200/80 text-[10.5px] font-bold text-slate-700"
              >
                {l.nativeName}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom Row: Independent Subscription Badge + Action */}
        <div className="pt-2.5 border-t border-slate-200/75 flex items-center justify-between gap-2">
          {isSubscribed ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-[10.5px] font-black shadow-2xs">
              <Crown className="w-3 h-3 text-amber-300" />
              <span>Active Pass</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSubscriptionsForApp(app.id);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100/90 hover:bg-amber-200 text-amber-950 border border-amber-300/80 text-[10.5px] font-extrabold transition-colors cursor-pointer"
              title="Subscribe independently for this examination"
            >
              <Lock className="w-3 h-3 text-amber-700" />
              <span>Subscribe</span>
            </button>
          )}

          {isCurrent ? (
            <span className="inline-flex items-center gap-1 text-xs font-black text-indigo-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Active</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-black text-slate-800 group-hover:text-indigo-700 transition-colors">
              <span>Open App</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-full space-y-5 pb-10 font-sans">
      {/* 1. HERO MARKETPLACE HEADER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#4C1D95] via-[#3730A3] to-[#0F766E] p-6 xl:p-7 text-white shadow-xl border border-indigo-300/30">
        <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-80 h-80 rounded-full bg-cyan-300/15 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-300 text-slate-950 text-[11px] font-black uppercase tracking-wider shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Unified Desktop Ecosystem</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-[11px] font-bold">
                <Globe className="w-3.5 h-3.5 text-amber-200" />
                <span>{apps.length} Examination Applications</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-[11px] font-bold">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>{activeSubscribedSet.size} Active {activeSubscribedSet.size === 1 ? 'Subscription' : 'Subscriptions'}</span>
              </span>
            </div>

            <h1 className="text-2xl xl:text-3xl font-black tracking-tight leading-tight">
              All-India 271 Examinations Marketplace
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/95 font-medium leading-relaxed max-w-2xl">
              Sign in once with your unified Learning Academy account to discover and switch across all Central &amp; State government exam portals. Each examination maintains its own independent subscription, mock tests, bookmarks, and analytics.
            </p>
          </div>

          {/* Active Exam Quick Pill */}
          <div className="bg-white/14 backdrop-blur-md border border-white/25 rounded-2xl p-4 min-w-[260px] max-w-xs shrink-0 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-amber-200">
              <span>Currently Selected Exam</span>
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="text-sm font-black text-white truncate" title={activeApp.name}>
              {activeApp.name}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] font-semibold text-indigo-100">
                {activeApp.jurisdiction || 'India'} • {activeApp.examCategory || 'Exam'}
              </span>
              <button
                type="button"
                onClick={() => onSelectApp(activeApp.id)}
                className="px-3 py-1 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 text-[11px] font-black cursor-pointer transition-colors"
              >
                Resume Study
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SEARCH + SCOPE TABS + MULTI-FILTER BAR */}
      <section className="rounded-3xl bg-gradient-to-br from-[#F4F1FF] via-[#F7F9FF] to-[#EFFBF7] border-2 border-indigo-200/80 p-4 sm:p-5 shadow-md space-y-4">
        {/* Search Input + Dropdown Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="relative lg:col-span-6">
            <Search className="w-4 h-4 text-indigo-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by exam name, state, UPSC, SSC, Banking, Telugu, Hindi..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border-2 border-indigo-200/90 text-xs sm:text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-200/40 shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* State Filter */}
          <div className="lg:col-span-3">
            <div className="relative flex items-center">
              <MapPin className="w-3.5 h-3.5 text-teal-600 absolute left-3 pointer-events-none" />
              <select
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  if (e.target.value !== 'All' && scope === 'central') setScope('all');
                }}
                aria-label="Filter by State"
                className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border-2 border-teal-200/90 text-xs font-extrabold text-slate-800 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="All">All States ({statesList.length})</option>
                {statesList.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Language Filter */}
          <div className="lg:col-span-3">
            <div className="relative flex items-center">
              <Languages className="w-3.5 h-3.5 text-purple-600 absolute left-3 pointer-events-none" />
              <select
                value={selectedLanguageFilter}
                onChange={(e) => setSelectedLanguageFilter(e.target.value)}
                aria-label="Filter by Language"
                className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-white border-2 border-purple-200/90 text-xs font-extrabold text-slate-800 focus:outline-none focus:border-purple-500 cursor-pointer"
              >
                <option value="All">All Languages ({languagesList.length})</option>
                {languagesList.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Scope Pills */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all' as const, label: 'All Apps', count: apps.length, icon: Compass },
              { id: 'central' as const, label: 'Central Govt', count: centralCount, icon: Building2 },
              { id: 'state' as const, label: 'State-Wise', count: stateCount, icon: MapPin },
              { id: 'subscribed' as const, label: 'My Passes', count: activeSubscribedSet.size, icon: Crown },
              { id: 'favorites' as const, label: 'Favorites', count: favoriteIds.length, icon: Star },
              { id: 'recent' as const, label: 'Recent', count: recentIds.length, icon: Clock },
            ].map((tab) => {
              const TabIcon = tab.icon;
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScope(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-transparent shadow-sm'
                      : 'bg-white/90 text-slate-700 border-indigo-200/80 hover:bg-indigo-50'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-indigo-100/80 text-indigo-800'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-900 border border-rose-200 text-xs font-black cursor-pointer transition-colors"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={() => setGroupBySection((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-xs font-extrabold text-indigo-900 hover:bg-indigo-50 cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5 text-indigo-600" />
              <span>{groupBySection ? 'Grouped Sections' : 'Flat Grid'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categoriesWithCounts.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold border transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white border-transparent shadow-sm'
                    : 'bg-white/85 text-slate-700 border-slate-200/90 hover:border-orange-300 hover:bg-orange-50/70'
                }`}
              >
                <span>{cat.name}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums px-1.5 py-0.2 rounded ${
                    active ? 'bg-white/25 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. RESULTS COUNT & SUBSCRIPTION ISOLATION NOTICE */}
      <div className="flex items-center justify-between flex-wrap gap-2 px-1">
        <p className="text-xs sm:text-sm font-black text-slate-800">
          Showing <span className="text-indigo-700 tabular-nums">{filteredApps.length}</span> of{' '}
          <span className="tabular-nums">{apps.length}</span> Examination Applications
        </p>
        <p className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-teal-600" />
          <span>Switching apps loads that exam&apos;s own subjects, tests &amp; independent subscription</span>
        </p>
      </div>

      {/* 4. APPLICATION CARDS CATALOG */}
      {filteredApps.length === 0 ? (
        <div className="rounded-3xl bg-white/90 border-2 border-dashed border-indigo-200 p-10 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-slate-900">No matching examination applications</h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto font-medium">
            Try clearing one of the filters or searching by state name (e.g. Andhra Pradesh, Telangana), category (UPSC, SSC, Banking), or language.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer transition-colors"
          >
            Show All {apps.length} Applications
          </button>
        </div>
      ) : groupBySection && !searchQuery.trim() && scope !== 'recent' && scope !== 'favorites' && scope !== 'subscribed' ? (
        <div className="space-y-7">
          {/* Central Government Section */}
          {groupedSections.centralApps.length > 0 && (
            <section className="space-y-3.5">
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#EDE9FE] via-[#E0E7FF] to-[#DFF5FF] border border-indigo-200/90">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-xs">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-indigo-950">Central Government Examinations</h2>
                    <p className="text-[11px] font-semibold text-indigo-800/80">
                      UPSC, SSC, Banking, Railways, Defence &amp; National Recruitment Boards
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white text-indigo-900 border border-indigo-200 text-xs font-black tabular-nums">
                  {groupedSections.centralApps.length} Apps
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {groupedSections.centralApps.map(renderAppCard)}
              </div>
            </section>
          )}

          {/* State-Wise Sections */}
          {groupedSections.stateSections.map(([stateName, stateApps]) => (
            <section key={stateName} className="space-y-3.5">
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#E6FAF3] via-[#EEF7FF] to-[#FFF6E5] border border-teal-200/85">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white flex items-center justify-center shadow-xs">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black text-teal-950">{stateName} Examinations</h2>
                    <p className="text-[11px] font-semibold text-teal-800/80">
                      State PSC, Police, Teaching, Forest &amp; Regional Recruitment Portals
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white text-teal-900 border border-teal-200 text-xs font-black tabular-nums">
                  {stateApps.length} {stateApps.length === 1 ? 'App' : 'Apps'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {stateApps.map(renderAppCard)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {filteredApps.slice(0, visibleLimit).map(renderAppCard)}
          </div>
          {filteredApps.length > visibleLimit && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 60)}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:brightness-105 text-white text-xs font-black shadow-md cursor-pointer transition-all"
              >
                Load More Applications ({filteredApps.length - visibleLimit} remaining)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
