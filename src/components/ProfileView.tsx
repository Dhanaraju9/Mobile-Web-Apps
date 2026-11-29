import React, { useState, useRef } from 'react';
import { 
  User, 
  Mail, 
  Shield, 
  Award, 
  BookOpen, 
  CheckCircle, 
  CreditCard, 
  Calendar, 
  Camera, 
  Upload, 
  Check, 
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
  ChevronRight,
  Receipt,
  FileText,
  HelpCircle,
  Sparkles,
  Copy
} from 'lucide-react';
import { AppConfig, SubscriptionPackage, SubscriptionHistoryItem, PaymentHistoryItem } from '../types';
import { getStoredSupportConfig, SupportConfig, WhatsAppBrandIcon, TelegramBrandIcon } from './SupportCenterModal';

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
}

export default function ProfileView({ 
  activeApp, 
  subscriptions, 
  subscriptionHistory,
  paymentHistory,
  onOpenCheckout, 
  onLogout,
  onOpenLegal,
  onOpenSettings,
  onOpenSupport
}: ProfileViewProps) {
  // Derive active subscription status from subscriptionHistory, paymentHistory, and localStorage
  const storedActiveSub = (() => {
    try {
      const raw = localStorage.getItem('aspirant_active_subscription');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const latestActiveSubItem = (subscriptionHistory || []).find((item) => item.status === 'active');
  const isPremium = Boolean(latestActiveSubItem || (storedActiveSub && storedActiveSub.status === 'active') || (paymentHistory && paymentHistory.some(p => p.status === 'success')));
  const currentPlan = latestActiveSubItem?.planName || storedActiveSub?.planName || 'Standard Plan';
  const activeExpiryLabel = latestActiveSubItem?.expiryDate || storedActiveSub?.expiryDate || (isPremium ? 'Active' : 'No active subscription');

  const [profilePic, setProfilePic] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<string>('https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=1200&q=80');
  const [activeTab, setActiveTab] = useState<'details' | 'history' | 'payments' | 'support'>('details');
  const [supportConfig, setSupportConfig] = useState<SupportConfig>(getStoredSupportConfig);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const handleUpdate = () => setSupportConfig(getStoredSupportConfig());
    window.addEventListener('support_config_updated', handleUpdate);
    return () => window.removeEventListener('support_config_updated', handleUpdate);
  }, []);

  const cleanCountry = (supportConfig.whatsappCountryCode || '91').replace(/\D/g, '') || '91';
  const cleanPhone = (supportConfig.whatsappPhoneNumber || '9493512768').replace(/\D/g, '');
  const waFull = `${cleanCountry}${cleanPhone}`;
  const formattedWa = `+${cleanCountry} ${cleanPhone}`;
  const cleanTg = (supportConfig.telegramUsername || 'DHANARAJU0').replace(/^@/, '').trim();
  const supportEmail = supportConfig.supportEmail || 'Sobhadhanaraju1@gmail.com';

  const handleCopyContact = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Real Logged-in User Data from Storage or Session
  const authUser = (() => {
    try {
      const raw = localStorage.getItem('aspirant_auth_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  })();

  const userData = {
    fullName: authUser?.displayName || authUser?.name || 'Registered Aspirant',
    username: authUser?.email ? `@${authUser.email.split('@')[0]}` : '@aspirant',
    email: authUser?.email || '',
    dateJoined: authUser?.createdAt || 'Active Aspirant',
    userId: authUser?.uid ? `ASP-${String(authUser.uid).slice(0, 8).toUpperCase()}` : 'ASP-MEMBER',
    membershipExpiry: activeExpiryLabel,
    isVerified: !!authUser
  };

  const displaySubHistory = subscriptionHistory || [];
  const displayPayHistory = paymentHistory || [];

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
    <div className="w-full max-w-4xl mx-auto space-y-3.5 pb-12 font-sans">
      
      {/* 1. Compact Profile Banner & Prominent Avatar Card */}
      <div className="relative bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-md">
        {/* Compact Cover Banner */}
        <div className="h-20 sm:h-24 w-full relative bg-slate-900 group">
          <img 
            src={coverImage} 
            alt="Cover" 
            className="w-full h-full object-cover opacity-65 group-hover:scale-105 transition-transform duration-700" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent"></div>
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
              {profilePic ? (
                <img src={profilePic} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <span>SR</span>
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
              className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-all shadow-2xs cursor-pointer"
              title="Logout Session"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Profile Navigation Tabs */}
      <div className="flex items-center p-1 bg-white rounded-xl border border-slate-200 shadow-2xs w-full sm:w-fit overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap gap-1">
        {[
          { id: 'details', label: 'Overview', icon: User },
          { id: 'history', label: 'Subscription History', icon: History },
          { id: 'payments', label: 'Payment History', icon: Receipt },
          { id: 'support', label: 'Help & Support', icon: HelpCircle },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-[11px] font-black transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === tab.id 
                ? 'bg-[#2C2013] text-[#FFFDF9] shadow-xs' 
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <tab.icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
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

          {/* 3. Customer Support & Help Center Card */}
          <div className="bg-gradient-to-br from-[#FFFDF9] via-[#FAF3E4] to-[#F3E5CA] rounded-2xl p-4 sm:p-5 border border-[#E6D4B5] shadow-sm space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#E6D4B5] pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#8A641B]">
                  <Sparkles className="w-3 h-3 text-[#B8860B]" />
                  <span>Concierge Help & Customer Support</span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-[#2C2013] font-serif">
                  Need Assistance with Your Account or Subscription?
                </h3>
              </div>
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="px-3.5 py-2 rounded-lg bg-[#FFFDF9] hover:bg-[#F5E9D3] text-[#2C2013] border border-[#D8C098] text-[11px] font-extrabold uppercase tracking-wider transition-all cursor-pointer shadow-2xs shrink-0 self-start sm:self-auto"
                >
                  Open Full Help Center
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Email Card */}
              <div className="bg-[#FFFFFF] rounded-xl p-3.5 border border-[#E6D5B8] hover:border-[#C59B27] shadow-2xs flex flex-col justify-between space-y-2.5 transition-all">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#FDF6E7] border border-[#E5CA8F] text-[#9A6B13] flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-[#2C2013]">Email Support</h4>
                      <p className="text-[10px] text-[#6E5A48] font-medium truncate">Account & billing desk</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#E6D5B8] text-[11px] font-bold text-[#2C2013] font-mono">
                    <span className="truncate" title={supportEmail}>{supportEmail}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyContact(supportEmail, 'email')}
                      className="text-[#8C6D32] hover:text-[#9A6B13] cursor-pointer ml-1 shrink-0"
                    >
                      {copiedKey === 'email' ? <Check className="w-3 h-3 text-[#15803D]" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <a
                  href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Account Support — ${activeApp.name}`)}`}
                  className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#B8860B] via-[#C99722] to-[#A37408] text-white text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <Mail className="w-3 h-3" />
                  <span>Send Email</span>
                </a>
              </div>

              {/* WhatsApp Card */}
              <div className="bg-[#FFFFFF] rounded-xl p-3.5 border border-[#E6D5B8] hover:border-[#C59B27] shadow-2xs flex flex-col justify-between space-y-2.5 transition-all">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#F3FAF6] border border-[#C6E7D4] text-[#15803D] flex items-center justify-center shrink-0">
                      <WhatsAppBrandIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-[#2C2013]">WhatsApp Support</h4>
                      <p className="text-[10px] text-[#6E5A48] font-medium truncate">Fast direct chat help</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#E6D5B8] text-[11px] font-bold text-[#2C2013] font-mono">
                    <span className="truncate">{formattedWa}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyContact(formattedWa, 'wa')}
                      className="text-[#8C6D32] hover:text-[#15803D] cursor-pointer ml-1 shrink-0"
                    >
                      {copiedKey === 'wa' ? <Check className="w-3 h-3 text-[#15803D]" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <a
                  href={`https://wa.me/${waFull}?text=${encodeURIComponent(`Hello Support Team, I need help with my ${activeApp.name} account (${userData.userId}).`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#1E8E52] to-[#157A43] text-white text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <WhatsAppBrandIcon className="w-3 h-3" />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>

              {/* Telegram Card */}
              <div className="bg-[#FFFFFF] rounded-xl p-3.5 border border-[#E6D5B8] hover:border-[#C59B27] shadow-2xs flex flex-col justify-between space-y-2.5 transition-all">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#F2F8FD] border border-[#C5E0F5] text-[#0369A1] flex items-center justify-center shrink-0">
                      <TelegramBrandIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-[#2C2013]">Telegram Support</h4>
                      <p className="text-[10px] text-[#6E5A48] font-medium truncate">Direct messenger support</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#E6D5B8] text-[11px] font-bold text-[#2C2013] font-mono">
                    <span className="truncate">@{cleanTg}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyContact(`@${cleanTg}`, 'tg')}
                      className="text-[#8C6D32] hover:text-[#0369A1] cursor-pointer ml-1 shrink-0"
                    >
                      {copiedKey === 'tg' ? <Check className="w-3 h-3 text-[#15803D]" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
                <a
                  href={`https://t.me/${cleanTg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-2xs"
                >
                  <TelegramBrandIcon className="w-3 h-3" />
                  <span>Open Telegram</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="bg-gradient-to-br from-[#FFFDF9] via-[#FAF3E4] to-[#F3E5CA] rounded-2xl p-4 sm:p-6 border border-[#E6D4B5] shadow-md space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6D4B5] pb-3.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#8A641B]">
                <Sparkles className="w-3 h-3 text-[#B8860B]" />
                <span>Official Aspirant Concierge</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-[#2C2013] font-serif">
                Customer Support & Help Center
              </h3>
              <p className="text-xs text-[#63513D] font-medium">
                {supportConfig.supportDescription}
              </p>
            </div>
            {onOpenSupport && (
              <button
                type="button"
                onClick={onOpenSupport}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#B8860B] to-[#9A6B13] text-white text-[11px] font-extrabold uppercase tracking-wider transition-all cursor-pointer shadow-xs shrink-0"
              >
                Open Interactive Help Center
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="bg-[#FFFFFF] rounded-xl p-4 border border-[#E6D5B8] shadow-2xs flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#FDF6E7] border border-[#E5CA8F] text-[#9A6B13] flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#2C2013]">Email Support</h4>
                  <p className="text-[11px] text-[#6E5A48] font-medium mt-0.5">Send detailed account or billing queries</p>
                </div>
                <p className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#E6D5B8] text-[11px] font-bold text-[#2C2013] font-mono truncate">
                  {supportEmail}
                </p>
              </div>
              <a
                href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Support Request — ${activeApp.name}`)}`}
                className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#B8860B] via-[#C99722] to-[#A37408] text-white text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send Email</span>
              </a>
            </div>

            <div className="bg-[#FFFFFF] rounded-xl p-4 border border-[#E6D5B8] shadow-2xs flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#F3FAF6] border border-[#C6E7D4] text-[#15803D] flex items-center justify-center">
                  <WhatsAppBrandIcon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#2C2013]">WhatsApp Support</h4>
                  <p className="text-[11px] text-[#6E5A48] font-medium mt-0.5">Instant chat for login & payment help</p>
                </div>
                <p className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#E6D5B8] text-[11px] font-bold text-[#2C2013] font-mono">
                  {formattedWa}
                </p>
              </div>
              <a
                href={`https://wa.me/${waFull}?text=${encodeURIComponent(`Hello Support Team, I need assistance with ${activeApp.name}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#1E8E52] to-[#157A43] text-white text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <WhatsAppBrandIcon className="w-3.5 h-3.5" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

            <div className="bg-[#FFFFFF] rounded-xl p-4 border border-[#E6D5B8] shadow-2xs flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#F2F8FD] border border-[#C5E0F5] text-[#0369A1] flex items-center justify-center">
                  <TelegramBrandIcon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#2C2013]">Telegram Support</h4>
                  <p className="text-[11px] text-[#6E5A48] font-medium mt-0.5">Connect on Telegram for direct assistance</p>
                </div>
                <p className="px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#E6D5B8] text-[11px] font-bold text-[#2C2013] font-mono">
                  @{cleanTg}
                </p>
              </div>
              <a
                href={`https://t.me/${cleanTg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0369A1] text-white text-[11px] font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <TelegramBrandIcon className="w-3.5 h-3.5" />
                <span>Open Telegram</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <History className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-black text-slate-900">Subscription Journey History</h3>
            </div>
          </div>

          <div className="space-y-2.5">
            {displaySubHistory.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-slate-50/50 rounded-xl border border-slate-100 group hover:border-indigo-100 transition-all">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                    {getHistoryIcon(item.type)}
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900">{item.planName}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {item.type} • {item.date}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${
                    item.status === 'active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-200 text-slate-500'
                  }`}>
                    {item.status}
                  </span>
                  <p className="text-[10px] font-bold text-slate-400 mt-0.5">Expires: {item.expiryDate}</p>
                </div>
              </div>
            ))}
            {displaySubHistory.length === 0 && (
              <div className="p-5 text-center text-slate-400 text-xs font-bold uppercase tracking-wider bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No subscription history available.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-md space-y-3.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Receipt className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-black text-slate-900">Payment & Billing Records</h3>
            </div>
          </div>

          <div className="space-y-2.5">
            {displayPayHistory.map((pay) => (
              <div key={pay.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200 hover:border-emerald-200 hover:shadow-sm transition-all cursor-pointer group">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-all">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{pay.method}</p>
                    <h4 className="text-xs font-black text-slate-900">{pay.date}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs font-black text-slate-900">{pay.currencySymbol}{pay.amount}</p>
                    <span className={`text-[9px] font-black uppercase tracking-wider ${
                      pay.status === 'success' ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {pay.status}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-300 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            ))}
            {displayPayHistory.length === 0 && (
              <div className="p-5 text-center text-slate-400 text-xs font-bold uppercase tracking-wider bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No payment records available.
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

