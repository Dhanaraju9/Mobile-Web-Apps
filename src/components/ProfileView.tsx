import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Shield, 
  Award, 
  CheckCircle, 
  CreditCard, 
  Calendar, 
  Camera, 
  Hash, 
  ShieldCheck, 
  Gem,
  LogOut,
  Image as ImageIcon,
  History,
  ArrowUpCircle,
  ArrowDownCircle,
  XCircle,
  RefreshCw,
  Receipt
} from 'lucide-react';
import { AppConfig, SubscriptionPackage, SubscriptionHistoryItem, PaymentHistoryItem } from '../types';
import {
  fetchMyLeaderboardProfile,
  LEADERBOARD_UPDATED_EVENT,
  UserLeaderboardProfile,
} from '../services/leaderboardService';
import { LeaderboardAchievementsPanel } from './LeaderboardAchievementsPanel';
import {
  getActiveAppSubscription,
  normalizeSubscriptionAppId,
  ENTITLEMENTS_UPDATED_EVENT,
} from '../lib/subscriptionAccess';

interface ProfileViewProps {
  activeApp: AppConfig;
  subscriptions: SubscriptionPackage[];
  subscriptionHistory: SubscriptionHistoryItem[];
  paymentHistory: PaymentHistoryItem[];
  onOpenCheckout?: (pack: SubscriptionPackage) => void;
  onLogout?: () => void;
  onOpenLegal?: (type: 'privacy' | 'terms') => void;
  onOpenSettings?: () => void;
  onOpenSupport?: () => void;
  onOpenLeaderboard?: () => void;
}

type UnifiedBillingRecord =
  | {
      kind: 'subscription';
      id: string;
      title: string;
      subtitle: string;
      date: string;
      status: string;
      expiryDate?: string;
      actionType: string;
    }
  | {
      kind: 'payment';
      id: string;
      title: string;
      subtitle: string;
      date: string;
      status: string;
      amountLabel: string;
    };

export default function ProfileView({ 
  activeApp, 
  subscriptionHistory,
  paymentHistory,
  onLogout,
  onOpenLeaderboard,
}: ProfileViewProps) {
  const [entitlementVersion, setEntitlementVersion] = useState(0);

  useEffect(() => {
    const onUpdate = () => setEntitlementVersion((v) => v + 1);
    window.addEventListener(ENTITLEMENTS_UPDATED_EVENT, onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener(ENTITLEMENTS_UPDATED_EVENT, onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, []);

  const normalizedActiveAppId = normalizeSubscriptionAppId(activeApp?.id);

  // Strictly filter subscription & payment history for ONLY the active exam app
  const displaySubHistory = useMemo(() => {
    return (subscriptionHistory || []).filter((item) => {
      if (!item.appId) return false;
      return normalizeSubscriptionAppId(item.appId) === normalizedActiveAppId;
    });
  }, [subscriptionHistory, normalizedActiveAppId]);

  const displayPayHistory = useMemo(() => {
    return (paymentHistory || []).filter((item) => {
      if (!item.appId) return false;
      return normalizeSubscriptionAppId(item.appId) === normalizedActiveAppId;
    });
  }, [paymentHistory, normalizedActiveAppId]);

  // Derive active subscription status STRICTLY for activeApp.id (never leaks across exams)
  const activeEntitlement = useMemo(() => {
    if (!activeApp?.id) return null;
    let dbState: any = undefined;
    try {
      const dbRaw = localStorage.getItem('aspirant_db_state');
      if (dbRaw) dbState = JSON.parse(dbRaw);
    } catch {}
    return getActiveAppSubscription(activeApp.id, { dbState });
  }, [activeApp?.id, entitlementVersion]);

  const latestActiveSubItem = displaySubHistory.find((item) => item.status === 'active');
  const isPremium = Boolean(activeEntitlement || latestActiveSubItem);
  const activeExpiryLabel =
    activeEntitlement?.subscriptionExpiry
      ? new Date(activeEntitlement.subscriptionExpiry).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : latestActiveSubItem?.expiryDate || 'No active subscription';

  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string>('https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=1200&q=80');
  const [activeTab, setActiveTab] = useState<'details' | 'billing'>('details');
  const [billingFilter, setBillingFilter] = useState<'all' | 'subscription' | 'payment'>('all');
  const [lbProfile, setLbProfile] = useState<UserLeaderboardProfile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      fetchMyLeaderboardProfile(activeApp?.id)
        .then((p) => {
          if (active && p) setLbProfile(p);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener(LEADERBOARD_UPDATED_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(LEADERBOARD_UPDATED_EVENT, load);
    };
  }, [activeApp?.id]);

  // Real Logged-in User Data from Storage or Session
  const authUser = (() => {
    try {
      const raw = localStorage.getItem('aspirant_auth_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  })();

  const resolvedEmail = authUser?.email || localStorage.getItem('aspirant_user_email') || '';
  const resolvedUid = authUser?.uid || localStorage.getItem('aspirant_user_uid') || '';
  const resolvedName =
    authUser?.fullName ||
    authUser?.displayName ||
    authUser?.name ||
    (resolvedEmail ? resolvedEmail.split('@')[0] : 'Registered Aspirant');

  const initials = resolvedName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() || '')
    .join('') || 'LA';

  const userData = {
    fullName: resolvedName,
    username: resolvedEmail ? `@${resolvedEmail.split('@')[0]}` : '@aspirant',
    email: resolvedEmail,
    dateJoined: authUser?.createdAt || 'Active Aspirant',
    userId: resolvedUid ? `ASP-${String(resolvedUid).slice(0, 8).toUpperCase()}` : 'ASP-MEMBER',
    membershipExpiry: activeExpiryLabel,
    isVerified: Boolean(authUser || resolvedUid),
    photoURL: authUser?.photoURL || null,
  };

  // Unified Subscription & Payment History timeline (strictly scoped to activeApp)
  const unifiedBillingRecords = useMemo<UnifiedBillingRecord[]>(() => {
    const subItems: UnifiedBillingRecord[] = displaySubHistory.map((item) => ({
      kind: 'subscription',
      id: `sub-${item.id}`,
      title: item.planName,
      subtitle: `${item.type} • ${item.date}`,
      date: item.date,
      status: item.status,
      expiryDate: item.expiryDate,
      actionType: item.type,
    }));

    const payItems: UnifiedBillingRecord[] = displayPayHistory.map((pay) => ({
      kind: 'payment',
      id: `pay-${pay.id}`,
      title: `${pay.method || 'Payment'} Transaction`,
      subtitle: pay.date,
      date: pay.date,
      status: pay.status,
      amountLabel: `${pay.currencySymbol || '₹'}${pay.amount}`,
    }));

    return [...subItems, ...payItems].sort((a, b) => {
      const ta = Date.parse(a.date);
      const tb = Date.parse(b.date);
      if (!isNaN(ta) && !isNaN(tb)) return tb - ta;
      return 0;
    });
  }, [displaySubHistory, displayPayHistory]);

  const filteredBillingRecords = useMemo(() => {
    if (billingFilter === 'all') return unifiedBillingRecords;
    return unifiedBillingRecords.filter((rec) => rec.kind === billingFilter);
  }, [unifiedBillingRecords, billingFilter]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'profile' | 'cover') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (type === 'profile') setProfilePic(reader.result as string);
        else setCoverImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const getHistoryIcon = (type: string) => {
    switch (type) {
      case 'purchase': return <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />;
      case 'upgrade': return <ArrowUpCircle className="h-3.5 w-3.5 text-indigo-500" />;
      case 'downgrade': return <ArrowDownCircle className="h-3.5 w-3.5 text-amber-500" />;
      case 'renewal': return <RefreshCw className="h-3.5 w-3.5 text-blue-500" />;
      case 'cancellation': return <XCircle className="h-3.5 w-3.5 text-rose-500" />;
      default: return <History className="h-3.5 w-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="w-full max-w-full space-y-3.5 pb-12 font-sans">
      
      {/* 1. Compact Profile Banner & Prominent Avatar Card */}
      <div className="relative bg-[#F4F7FF] rounded-2xl overflow-hidden border border-indigo-200/80 shadow-md">
        {/* Compact Cover Banner */}
        <div className="h-20 sm:h-24 w-full relative bg-gradient-to-r from-indigo-500 via-sky-500 to-violet-500 group">
          <img 
            src={coverImage} 
            alt="Cover" 
            className="w-full h-full object-cover opacity-70 group-hover:scale-105 transition-transform duration-700" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-indigo-700/65 via-indigo-500/20 to-transparent"></div>
          <button 
            onClick={() => coverInputRef.current?.click()}
            className="absolute top-2.5 right-2.5 p-1.5 bg-white/15 backdrop-blur-md rounded-lg text-white border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            title="Change Cover Image"
          >
            <ImageIcon className="h-3.5 w-3.5" />
          </button>
          <input type="file" ref={coverInputRef} onChange={(e) => handleImageUpload(e, 'cover')} accept="image/*" className="hidden" />
        </div>

        {/* Profile Content Row with 100% Larger Avatar */}
        <div className="px-4 sm:px-6 pb-4 -mt-14 sm:-mt-16 relative z-10 flex items-end gap-4 sm:gap-5">
          <div className="relative group shrink-0">
            <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-3xl bg-gradient-to-tr from-orange-500 to-amber-400 text-white text-3xl sm:text-4xl font-black flex items-center justify-center shadow-xl overflow-hidden border-4 border-white ring-1 ring-slate-200/80">
              {profilePic || userData.photoURL ? (
                <img src={profilePic || userData.photoURL} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 p-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-white shadow-md border-2 border-white cursor-pointer hover:scale-105 transition-transform"
              title="Change Profile Photo"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input type="file" ref={fileInputRef} onChange={(e) => handleImageUpload(e, 'profile')} accept="image/*" className="hidden" />
          </div>

          <div className="flex-1 min-w-0 pt-14 sm:pt-16 pb-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-xl font-black text-slate-900 flex items-center gap-1.5 truncate">
                <span className="truncate">{userData.fullName}</span>
                {userData.isVerified && (
                  <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-600 fill-indigo-100 shrink-0" />
                )}
              </h2>
              {isPremium ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-md text-[9px] font-black uppercase tracking-wider shadow-xs">
                  <Gem className="h-2.5 w-2.5" /> Elite Premium
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md text-[9px] font-black uppercase tracking-wider border border-slate-200">
                  Standard
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1">
              <span className="text-xs font-bold text-slate-500 truncate">{userData.username}</span>
              <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-md truncate max-w-full">
                Goal: {activeApp.name}
              </span>
            </div>
          </div>

          <div className="shrink-0 pt-14 sm:pt-16 pb-0.5">
            <button
              onClick={onLogout}
              className="p-2 bg-[#EEF3FF] border border-indigo-200/80 rounded-xl text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-all shadow-2xs cursor-pointer"
              title="Logout Session"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Profile Navigation Tabs (Merged Subscription & Payment History) */}
      <div className="flex items-center p-1 bg-[#EEF3FF] rounded-xl border border-indigo-200/80 shadow-2xs w-full sm:w-fit gap-1">
        {[
          { id: 'details' as const, label: 'Overview', icon: User },
          {
            id: 'billing' as const,
            label: 'Subscriptions & Payments',
            icon: Receipt,
            count: unifiedBillingRecords.length,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-[11px] font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === tab.id 
                ? 'bg-indigo-600 text-white shadow-xs' 
                : 'text-slate-600 hover:bg-indigo-100/70'
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && tab.count > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-md text-[9px] font-black tabular-nums ${
                  activeTab === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <div className="space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* 2. Detailed Profile Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Contact & Identity Information */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <User className="h-3.5 w-3.5 text-indigo-600" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Account Details</h3>
              </div>
              
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0">
                      <Mail className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black text-slate-400 uppercase">Email Address (Verified)</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{userData.email || 'Not Linked'}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 font-black text-[9px] border border-emerald-200 shrink-0">Secure</span>
                </div>

                <div className="flex items-center justify-between gap-2 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors shrink-0">
                      <Hash className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black text-slate-400 uppercase">User Identification ID</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{userData.userId}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Membership & Journey Information */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Award className="h-3.5 w-3.5 text-orange-600" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">Subscription Status</h3>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-orange-600 transition-colors shrink-0">
                      <Calendar className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black text-slate-400 uppercase">Date Joined Portal</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{userData.dateJoined}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600 shrink-0">
                      <Shield className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black text-slate-400 uppercase">Membership Status</p>
                      <p className="text-xs font-black text-orange-700 truncate">{isPremium ? 'Active (Premium Elite)' : 'Inactive'}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-7 w-7 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:text-orange-600 transition-colors shrink-0">
                      <CheckCircle className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[9px] font-black text-slate-400 uppercase">Membership Expiry</p>
                      <p className="text-xs font-bold text-slate-800 truncate">{isPremium ? userData.membershipExpiry : 'N/A'}</p>
                    </div>
                  </div>
                  {isPremium && <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[9px] font-black rounded-md uppercase shrink-0">Valid</span>}
                </div>
              </div>
            </div>
          </div>

          {/* 3. Verified League, Level & Achievement Badges Showcase */}
          <LeaderboardAchievementsPanel
            profile={lbProfile}
            compact
            onOpenLeaderboard={onOpenLeaderboard}
          />
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <Receipt className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Subscriptions & Payment History</h3>
                <p className="text-[10px] font-bold text-slate-400">
                  {displaySubHistory.length} {displaySubHistory.length === 1 ? 'Subscription' : 'Subscriptions'} • {displayPayHistory.length} {displayPayHistory.length === 1 ? 'Payment' : 'Payments'}
                </p>
              </div>
            </div>

            {/* Compact Filter Switcher */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg w-fit">
              {[
                { id: 'all' as const, label: `All (${unifiedBillingRecords.length})` },
                { id: 'subscription' as const, label: `Plans (${displaySubHistory.length})` },
                { id: 'payment' as const, label: `Payments (${displayPayHistory.length})` },
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setBillingFilter(pill.id)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer ${
                    billingFilter === pill.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {filteredBillingRecords.map((rec) =>
              rec.kind === 'subscription' ? (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {getHistoryIcon(rec.actionType)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-black text-slate-900 truncate">{rec.title}</h4>
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-black uppercase tracking-wider shrink-0">
                          Subscription
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
                        {rec.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                        rec.status === 'active'
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {rec.status}
                    </span>
                    {rec.expiryDate && (
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5">Expires: {rec.expiryDate}</p>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-slate-200 hover:border-emerald-200 hover:shadow-xs transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                      <CreditCard className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="text-xs font-black text-slate-900 truncate">{rec.title}</h4>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-black uppercase tracking-wider shrink-0">
                          Payment
                        </span>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 truncate">{rec.subtitle}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-slate-900 tabular-nums">{rec.amountLabel}</p>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider mt-0.5 ${
                        rec.status === 'success'
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                          : 'bg-rose-50 text-rose-600 border border-rose-200'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                </div>
              )
            )}

            {filteredBillingRecords.length === 0 && (
              <div className="col-span-full p-6 text-center text-slate-400 text-xs font-bold uppercase tracking-wider bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No subscription or payment records available.
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

