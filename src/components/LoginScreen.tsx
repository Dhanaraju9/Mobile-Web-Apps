import React, { useState, useEffect, useRef } from 'react';
import { AppConfig } from '../types';
import { 
  ShieldCheck, ArrowRight, ArrowLeft, 
  Sparkles, CheckCircle2, AlertCircle, Mail, 
  RotateCw, Globe, Award, BookOpen, KeyRound,
  UserPlus, LogIn, Lock, User
} from 'lucide-react';

import amaravatiImg from '../assets/images/indian_scene_amaravati_1793199163663.jpg';
import vizagImg from '../assets/images/indian_scene_vizag_1793199164358.jpg';
import tirumalaImg from '../assets/images/indian_scene_tirumala_1793199164313.jpg';
import charminarImg from '../assets/images/indian_scene_charminar_1793199164493.jpg';
import aspirantHubImg from '../assets/images/login_hero_card_1793198668631.jpg';

const INDIAN_LUXURY_SCENES = [
  {
    id: 'amaravati',
    image: amaravatiImg,
    fallbackUrl: '/src/assets/images/indian_scene_amaravati_1793199163663.jpg',
    badgeEn: 'AP Capital Landmark',
    badgeTe: 'అమరావతి రాజధాని & విధానసౌధ భవనం',
    titleEn: 'Amaravati Capital & Judicial Complex',
    titleTe: 'అమరావతి విధానసౌధ & న్యాయ సముదాయం',
    descEn: 'Pride of Civil Administration, High Court & State Governance',
    descTe: 'ఆంధ్రప్రదేశ్ పాలనా హృదయభూమి & నవ్యాంధ్ర ప్రగతి సౌధం',
  },
  {
    id: 'vizag',
    image: vizagImg,
    fallbackUrl: '/src/assets/images/indian_scene_vizag_1793199164358.jpg',
    badgeEn: 'Vizag Marine Promenade',
    badgeTe: 'వైజాగ్ మెరైన్ డ్రైవ్ & పోర్ట్ సిటీ',
    titleEn: 'Visakhapatnam Jewel of Coastline',
    titleTe: 'విశాఖపట్నం స్వయం సమృద్ధి తీరం',
    descEn: 'Economic & Maritime Hub of Andhra Pradesh',
    descTe: 'స్మార్ట్ పోర్ట్ సిటీ, ఐటీ కారిడార్ & ఆర్థిక చోదక శక్తి',
  },
  {
    id: 'tirumala',
    image: tirumalaImg,
    fallbackUrl: '/src/assets/images/indian_scene_tirumala_1793199164313.jpg',
    badgeEn: 'Sacred Heritage',
    badgeTe: 'దివ్య పుణ్యక్షేత్రం & శైల శిఖరాలు',
    titleEn: 'Tirumala Sacred Heritage Hills',
    titleTe: 'తిరుమల ఆధ్యాత్మిక శైల శిఖరాలు',
    descEn: 'Spiritual Culture, Divine Grandeur & Serene Hillscapes',
    descTe: 'సనాతన సంస్కృతి, సాంప్రదాయం & దివ్య సౌందర్య వైభవం',
  },
  {
    id: 'charminar',
    image: charminarImg,
    fallbackUrl: '/src/assets/images/indian_scene_charminar_1793199164493.jpg',
    badgeEn: 'Golden Heritage',
    badgeTe: 'స్వర్ణ వారసత్వ చారిత్రక చిహ్నం',
    titleEn: 'Charminar Historic Architecture',
    titleTe: 'చార్మినార్ చారిత్రక ఘనత',
    descEn: 'Centuries of Cultural & Architectural Glory',
    descTe: 'తెలుగు సాంస్కృతిక వైభవం & చారిత్రక ప్రతీక',
  },
  {
    id: 'aspirant_hub',
    image: aspirantHubImg,
    fallbackUrl: '/src/assets/images/login_hero_card_1793198668631.jpg',
    badgeEn: 'Civil Services Portal',
    badgeTe: 'ప్రభుత్వ ఉద్యోగ లక్ష్య సాధన',
    titleEn: 'Aspiration to Achievement',
    titleTe: 'కృషితో నాస్తి దుర్భిక్షం',
    descEn: 'Master Syllabus Units, High-Yield Drills & State Ranks',
    descTe: 'సిలబస్ యూనిట్లు, హై-ఈల్డ్ ప్రాక్టీస్ & స్టేట్ వైడ్ ర్యాంకింగ్స్',
  },
];

import { motion, AnimatePresence } from 'motion/react';
import {
  registerWithEmailPassword,
  loginWithEmailPassword,
  resetUserPassword,
  loginWithSupabaseGoogle,
} from '../lib/supabase';
import ApEmblem from './auth/ApEmblem';
import { syncUserProfileToSupabase, getResolvedCarouselConfig, fetchLoginCarouselConfigsFromSupabase } from '../services/supabaseService';
import CarouselShowcase from './carousel/CarouselShowcase';
import { LoginCarouselConfig } from '../lib/carouselTransitions';
import { preloadAllCarouselScenes } from '../lib/carouselImagePreloader';

interface LoginScreenProps {
  activeApp: AppConfig;
  onLoginSuccess: () => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
}

export default function LoginScreen({ activeApp, onLoginSuccess, onOpenLegal }: LoginScreenProps) {
  // Email Auth Mode: 'signin' | 'register' | 'forgot'
  const [emailAuthMode, setEmailAuthMode] = useState<'signin' | 'register' | 'forgot'>('signin');
  // Language: 'en' | 'te'
  const [language, setLanguage] = useState<'en' | 'te'>('en');

  const appSupportsTelugu = activeApp?.locale === 'te' || activeApp?.id?.includes('-te') || (activeApp?.mediums && activeApp?.mediums.includes('Telugu'));
  const rawExamName = activeApp?.name || 'APPSC GROUP 2';
  const examName = rawExamName.replace(/Group\s*2/gi, 'GROUP 2');

  // Environment detection: Demo login is active ONLY in development / demo environments
  const isDevEnvironment =
    Boolean(import.meta.env.DEV) ||
    import.meta.env.MODE === 'development' ||
    (typeof window !== 'undefined' && (
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.includes('ais-dev') ||
      window.location.hostname.includes('run.app') ||
      window.location.port === '3000'
    ));

  // Form Inputs
  const [emailAddress, setEmailAddress] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailDisplayName, setEmailDisplayName] = useState('');
  
  // UI & Feedback States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Active luxury Indian scene index for carousel
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  // Resolved Login Carousel Transition Configuration
  const [carouselConfig, setCarouselConfig] = useState<LoginCarouselConfig>(() =>
    getResolvedCarouselConfig(activeApp?.id || 'default')
  );

  useEffect(() => {
    const syncConfig = () => {
      const resolved = getResolvedCarouselConfig(activeApp?.id || 'default');
      setCarouselConfig(resolved);
    };

    syncConfig();
    fetchLoginCarouselConfigsFromSupabase()
      .then(() => syncConfig())
      .catch(() => {});

    window.addEventListener('aspirant_carousel_config_updated', syncConfig);
    window.addEventListener('aspirant_carousel_config_deleted', syncConfig);
    return () => {
      window.removeEventListener('aspirant_carousel_config_updated', syncConfig);
      window.removeEventListener('aspirant_carousel_config_deleted', syncConfig);
    };
  }, [activeApp?.id]);

  // Warm and decode all carousel images into memory cache immediately on mount
  useEffect(() => {
    preloadAllCarouselScenes();
  }, []);

  const handleToggleLanguage = () => {
    setLanguage((previous) => (previous === 'en' ? 'te' : 'en'));
  };

  const handleGoogleLogin = async () => {
    setIsGoogleSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const res = await loginWithSupabaseGoogle();
      if (res.user) {
        await syncUserProfileToSupabase(res.user);
        localStorage.setItem(`aspirant_user_logged_in_${activeApp?.id || 'app'}`, 'true');
        localStorage.setItem('aspirant_user_logged_in', 'true');
        localStorage.setItem('aspirant_user_uid', res.user.uid);
        if (res.user.email) {
          localStorage.setItem('aspirant_user_email', res.user.email);
        }
        setSuccessMsg(language === 'te' ? 'Google తో విజయవంతంగా లాగిన్ అయ్యారు!' : 'Signed in with Google successfully!');
        setTimeout(() => {
          onLoginSuccess();
        }, 300);
        return;
      }
    } catch (err: any) {
      console.warn('Google sign-in error:', err);
      let msg = language === 'te' ? 'Google సైన్-ఇన్ విఫలమైంది.' : 'Google sign-in failed. Please try again.';
      if (err?.message) {
        msg = err.message;
      }
      setErrorMsg(msg);
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const email = emailAddress.trim().toLowerCase();

    if (!email || !email.includes('@')) {
      setErrorMsg(
        language === 'te'
          ? 'దయచేసి సరైన ఈమెయిల్ చిరునామాను నమోదు చేయండి.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (emailAuthMode === 'forgot') {
      setIsSubmitting(true);
      try {
        await resetUserPassword(email);
        setSuccessMsg(
          language === 'te'
            ? 'పాస్‌వర్డ్ రీసెట్ లింక్ మీ ఈమెయిల్‌కు పంపబడింది! దయచేసి ఇన్బాక్స్ తనిఖీ చేయండి.'
            : 'Password reset link sent to your email! Please check your inbox.'
        );
      } catch (err: any) {
        setErrorMsg(err.message || 'Failed to send password reset email. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!emailPassword || emailPassword.length < 6) {
      setErrorMsg(
        language === 'te'
          ? 'పాస్‌వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి.'
          : 'Password must be at least 6 characters long.'
      );
      return;
    }

    // Demo Account Email Login (Development / Demo Environment Only)
    if (isDevEnvironment && emailPassword === '123456' && (email === 'demo@aspirant.app' || email.includes('demo'))) {
      setIsSubmitting(true);
      const demoUser = {
        uid: 'usr_demo_appsc_group2',
        displayName: 'Demo Aspirant (APPSC GROUP 2)',
        email: 'demo@aspirant.app',
        emailVerified: true,
      };
      try {
        await syncUserProfileToSupabase(demoUser as any);
      } catch (syncErr) {
        console.warn('Demo profile sync notice:', syncErr);
      }
      localStorage.setItem(`aspirant_user_logged_in_${activeApp?.id || 'app'}`, 'true');
      localStorage.setItem('aspirant_user_logged_in', 'true');
      localStorage.setItem('aspirant_user_uid', demoUser.uid);
      localStorage.setItem('aspirant_user_email', demoUser.email);
      setSuccessMsg(language === 'te' ? 'విజయవంతంగా లాగిన్ అయ్యారు!' : 'Signed in successfully!');
      setTimeout(() => {
        onLoginSuccess();
      }, 300);
      return;
    }

    setIsSubmitting(true);
    try {
      if (emailAuthMode === 'register') {
        const authRes: any = await registerWithEmailPassword(email, emailPassword, emailDisplayName.trim() || undefined);
        if (authRes) {
          await syncUserProfileToSupabase(authRes);
        }
        setSuccessMsg(
          language === 'te'
            ? 'ఖాతా విజయవంతంగా సృష్టించబడింది! స్వాగతం.'
            : 'Account created successfully! Welcome to the portal.'
        );
        setTimeout(() => {
          onLoginSuccess();
        }, 300);
      } else {
        const authRes: any = await loginWithEmailPassword(email, emailPassword);
        if (authRes) {
          await syncUserProfileToSupabase(authRes);
        }
        setSuccessMsg(
          language === 'te'
            ? 'విజయవంతంగా లాగిన్ అయ్యారు!'
            : 'Signed in successfully!'
        );
        setTimeout(() => {
          onLoginSuccess();
        }, 300);
      }
    } catch (err: any) {
      console.warn('Email authentication notice:', err);
      let friendlyMsg = err.message || 'Authentication failed. Please verify credentials.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        friendlyMsg = language === 'te' 
          ? 'ఈమెయిల్ లేదా పాస్‌వర్డ్ సరైనది కాదు.' 
          : 'Invalid email or password. If you are a new user, click Create Account.';
      } else if (err.code === 'auth/email-already-in-use') {
        friendlyMsg = language === 'te'
          ? 'ఈ ఈమెయిల్ ఇప్పటికే నమోదు చేయబడింది. దయచేసి సైన్ ఇన్ చేయండి.'
          : 'Email is already registered. Please click Sign In.';
      }
      setErrorMsg(friendlyMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#FAF8F5] via-[#F4EFE6] to-[#EAE1D2] text-stone-900 flex flex-col justify-between items-center px-3 sm:px-4 pt-2 pb-3 sm:py-5 lg:py-7 font-sans selection:bg-amber-600 selection:text-white relative overflow-x-hidden">
      {/* Luminous Warm Luxury Ambient Lighting */}
      <div className="fixed top-12 left-1/4 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-to-br from-amber-300/25 via-amber-200/15 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="fixed bottom-10 right-1/4 w-[550px] h-[550px] bg-gradient-to-tl from-amber-400/20 via-orange-200/15 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="fixed top-1/2 right-10 w-[350px] h-[350px] bg-amber-200/15 rounded-full blur-3xl pointer-events-none" />

      {/* ========================================================================= */}
      {/* 1. TOP HEADER & BRANDING                                                  */}
      {/* ========================================================================= */}
      <header className="relative z-10 w-full max-w-7xl flex items-center justify-between pt-0.5 pb-1 sm:py-2 mb-1.5 sm:mb-2 px-1 sm:px-2">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="p-1 sm:p-1.5 rounded-2xl bg-white border-2 border-amber-300/70 shadow-sm shrink-0">
            <ApEmblem size={34} />
          </div>
          <div>
            <h1 className="text-stone-900 font-black text-sm sm:text-lg lg:text-xl tracking-tight leading-tight flex items-center gap-1.5 sm:gap-2">
              <span>{examName}</span>
              <span className="text-[9px] sm:text-[11px] font-black uppercase bg-gradient-to-r from-amber-600 to-amber-500 text-white px-1.5 sm:px-2 py-0.5 rounded-full shadow-xs">
                Official
              </span>
            </h1>
            <p className="text-[11px] sm:text-xs text-stone-600 font-semibold leading-tight">
              {language === 'te' && appSupportsTelugu ? 'పోటీ పరీక్షల సాధన & మాక్ టెస్ట్ వేదిక' : 'Official Aspirant Exam Prep & MCQ Arena'}
            </p>
          </div>
        </div>

        {appSupportsTelugu && (
          <button
            type="button"
            onClick={handleToggleLanguage}
            className="flex items-center gap-1.5 sm:gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white hover:bg-stone-50 border border-amber-200/80 text-xs font-bold text-stone-800 transition-all shadow-xs cursor-pointer hover:shadow-sm"
          >
            <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600" />
            <span>{language === 'te' ? 'English' : 'తెలుగు'}</span>
          </button>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. MAIN SHOWCASE: CAROUSEL HERO + AUTHENTICATION CARD                    */}
      {/* ========================================================================= */}
      <main className="relative z-10 w-full max-w-7xl mt-0.5 sm:mt-1 mb-auto lg:my-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 xl:gap-10 items-center">
        
        {/* LEFT: CAROUSEL HERO SHOWCASE */}
        <section className="lg:col-span-6 xl:col-span-6 flex flex-col gap-2.5 sm:gap-3 max-w-2xl mx-auto lg:max-w-none w-full">
          <CarouselShowcase
            config={carouselConfig}
            scenes={INDIAN_LUXURY_SCENES}
            activeSceneIndex={activeSceneIndex}
            setActiveSceneIndex={setActiveSceneIndex}
            language={language}
            aspectClassName="h-[240px] sm:h-[300px] md:h-[345px] lg:h-[500px] xl:h-[540px] w-full"
            showControls={true}
            showBadges={true}
            showPagination={true}
            isInteractive={true}
          />

          {/* Desktop Prestige Feature Strip */}
          <div className="hidden lg:flex items-center justify-between px-4 py-2.5 rounded-2xl bg-white/80 border border-amber-200/80 shadow-xs text-[11px] xl:text-xs font-bold text-stone-700 backdrop-blur-md">
            <div className="flex items-center gap-1.5 xl:gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-emerald-600 shrink-0" />
              <span>{language === 'te' ? '100% అధికారిక సిలబస్' : '100% Official Exam Syllabus'}</span>
            </div>
            <div className="h-3 w-px bg-stone-300" />
            <div className="flex items-center gap-1.5 xl:gap-2">
              <BookOpen className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-amber-600 shrink-0" />
              <span>{language === 'te' ? '5000+ అధ్యాయాల వారీ ప్రశ్నలు' : '5,000+ Topic Wise MCQs'}</span>
            </div>
            <div className="h-3 w-px bg-stone-300" />
            <div className="flex items-center gap-1.5 xl:gap-2">
              <Award className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-indigo-600 shrink-0" />
              <span>{language === 'te' ? 'ఆంధ్రప్రదేశ్ & తెలంగాణ టెస్ట్ సిరీస్' : 'AP & TS Real-time Mock Tests'}</span>
            </div>
          </div>
        </section>

        {/* RIGHT: PREMIUM AUTHENTICATION CARD */}
        <section className="lg:col-span-6 xl:col-span-6 flex flex-col justify-center max-w-xl mx-auto lg:max-w-none w-full">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="w-full bg-white/95 backdrop-blur-2xl rounded-3xl border-2 border-amber-200/80 shadow-[0_25px_60px_-15px_rgba(180,130,40,0.16)] p-5 sm:p-7 flex flex-col gap-4 sm:gap-5 relative overflow-hidden"
          >
            {/* Top Royal Gold Accent Bar */}
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-600 via-amber-400 to-amber-600" />

            {/* Login Card Heading */}
            <div className="space-y-1 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-1.5 mb-0.5">
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-900 border border-amber-300/80 shadow-2xs">
                  APPSC GROUP 2
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight flex items-center justify-center sm:justify-start gap-2">
                <span>{language === 'te' ? 'అభ్యర్థి సైన్ ఇన్ వేదిక' : 'Aspirant Portal Sign In'}</span>
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 font-semibold">
                {language === 'te' 
                  ? 'APPSC GROUP 2 సాధన కోసం Google లేదా మీ ఈమెయిల్‌తో తక్షణమే లాగిన్ అవ్వండి' 
                  : 'Log in to APPSC GROUP 2 Portal with Google One-Tap or Email account'}
              </p>
            </div>

            {/* Alerts */}
            <AnimatePresence mode="wait">
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2.5 shadow-xs"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="flex-1 leading-snug">{errorMsg}</span>
                </motion.div>
              )}

              {successMsg && !errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2.5 shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="flex-1 leading-snug">{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* ======================================================== */}
            {/* 1. GOOGLE ONE-TAP & SIGN-IN BUTTON                       */}
            {/* ======================================================== */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isGoogleSubmitting || isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-stone-50 text-stone-800 font-extrabold text-sm transition-all flex items-center justify-center gap-3 shadow-sm hover:shadow-md cursor-pointer border-2 border-stone-200 hover:border-amber-400 active:scale-[0.99] disabled:opacity-50"
              >
                {isGoogleSubmitting ? (
                  <>
                    <RotateCw className="w-4 h-4 animate-spin text-amber-600" />
                    <span>{language === 'te' ? 'Google లాగిన్ అవుతోంది...' : 'Signing in with Google...'}</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    <span>{language === 'te' ? 'Google తో కొనసాగించండి' : 'Continue with Google'}</span>
                  </>
                )}
              </button>

              <div className="relative flex items-center justify-center my-2">
                <div className="border-t border-stone-200 w-full" />
                <span className="bg-white px-3 text-[10px] text-stone-500 font-extrabold uppercase tracking-wider shrink-0">
                  {language === 'te' ? 'లేదా ఈమెయిల్ ఖాతాతో' : 'or with email account'}
                </span>
              </div>
            </div>

            {/* ======================================================== */}
            {/* 2. EMAIL AUTHENTICATION MODE TABS & FORM                 */}
            {/* ======================================================== */}
            <div className="space-y-4">
              {/* Sub Mode Selector Tabs */}
              <div className="grid grid-cols-3 gap-1 bg-[#FAF7F2] p-1.5 rounded-2xl border border-amber-200/80 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode('signin');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    emailAuthMode === 'signin'
                      ? 'bg-white text-amber-900 border border-amber-300/80 shadow-xs font-extrabold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 text-amber-600" />
                  <span>{language === 'te' ? 'సైన్ ఇన్' : 'Sign In'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode('register');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    emailAuthMode === 'register'
                      ? 'bg-white text-amber-900 border border-amber-300/80 shadow-xs font-extrabold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 text-amber-600" />
                  <span>{language === 'te' ? 'కొత్త ఖాతా' : 'Create Account'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEmailAuthMode('forgot');
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className={`py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    emailAuthMode === 'forgot'
                      ? 'bg-white text-amber-900 border border-amber-300/80 shadow-xs font-extrabold'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                  <span>{language === 'te' ? 'రీసెట్' : 'Forgot Password'}</span>
                </button>
              </div>

              {/* Email Authentication Form */}
              <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5">
                {emailAuthMode === 'register' && (
                  <div>
                    <label className="text-xs font-bold text-stone-700 block mb-1 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-amber-600" />
                      <span>{language === 'te' ? 'పూర్తి పేరు' : 'Full Name'}</span>
                    </label>
                    <input
                      type="text"
                      value={emailDisplayName}
                      onChange={(e) => setEmailDisplayName(e.target.value)}
                      placeholder={language === 'te' ? 'అభ్యర్థి పేరు' : 'Full Name (e.g., K. Srinivas)'}
                      className="w-full bg-[#FAF8F5] border-2 border-stone-200 focus:border-amber-600 focus:bg-white rounded-xl px-3.5 py-3 text-xs font-bold text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-4 focus:ring-amber-200/50 shadow-inner transition-all"
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-stone-700 block mb-1 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-amber-600" />
                    <span>{language === 'te' ? 'ఈమెయిల్ చిరునామా' : 'Email Address'}</span>
                  </label>
                  <input
                    type="email"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                    placeholder="aspirant@gmail.com"
                    required
                    className="w-full bg-[#FAF8F5] border-2 border-stone-200 focus:border-amber-600 focus:bg-white rounded-xl px-3.5 py-3 text-xs font-bold text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-4 focus:ring-amber-200/50 shadow-inner transition-all"
                  />
                </div>

                {emailAuthMode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-stone-700 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        <span>{language === 'te' ? 'పాస్‌వర్డ్' : 'Password'}</span>
                      </label>
                      {emailAuthMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEmailAuthMode('forgot');
                            setErrorMsg('');
                            setSuccessMsg('');
                          }}
                          className="text-[11px] font-bold text-amber-700 hover:text-amber-900 hover:underline cursor-pointer"
                        >
                          {language === 'te' ? 'పాస్‌వర్డ్ మర్చిపోయారా?' : 'Forgot Password?'}
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      value={emailPassword}
                      onChange={(e) => setEmailPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={6}
                      className="w-full bg-[#FAF8F5] border-2 border-stone-200 focus:border-amber-600 focus:bg-white rounded-xl px-3.5 py-3 text-xs font-bold text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-4 focus:ring-amber-200/50 shadow-inner transition-all"
                    />
                  </div>
                )}

                {emailAuthMode === 'forgot' && (
                  <p className="text-[11px] text-stone-500 font-medium leading-relaxed bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/60">
                    {language === 'te'
                      ? 'మీ ఇమెయిల్‌కి పాస్‌వర్డ్ రీసెట్ లింక్ పంపబడుతుంది. దాన్ని నొక్కి కొత్త పాస్‌వర్డ్ సృష్టించుకోవచ్చు.'
                      : 'We will send a password reset verification link to your email address. Click the link to reset your password.'}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || isGoogleSubmitting}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-500 text-white font-black text-xs sm:text-sm active:scale-[0.99] disabled:opacity-50 transition-all shadow-md shadow-amber-600/20 flex items-center justify-center gap-2 cursor-pointer mt-2"
                >
                  {isSubmitting ? (
                    <>
                      <RotateCw className="w-4 h-4 animate-spin text-white" />
                      <span>
                        {emailAuthMode === 'register' 
                          ? (language === 'te' ? 'ఖాతా సృష్టిస్తోంది...' : 'Creating Account...')
                          : emailAuthMode === 'forgot'
                          ? (language === 'te' ? 'లింక్ పంపుతోంది...' : 'Sending Reset Link...')
                          : (language === 'te' ? 'లాగిన్ అవుతోంది...' : 'Signing In...')}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {emailAuthMode === 'register' 
                          ? (language === 'te' ? 'ఖాతా సృష్టించండి & ప్రారంభించండి' : 'Create Account & Begin')
                          : emailAuthMode === 'forgot'
                          ? (language === 'te' ? 'పాస్‌వర్డ్ రీసెట్ లింక్ పంపండి' : 'Send Password Reset Link')
                          : (language === 'te' ? 'పోర్టల్‌లోకి సైన్ ఇన్ చేయండి' : 'Sign In to Portal')}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Toggle links at bottom */}
              <div className="text-center pt-1">
                {emailAuthMode === 'signin' && (
                  <p className="text-xs text-stone-600 font-medium">
                    {language === 'te' ? 'ఖాతా లేదా?' : "Don't have an account?"}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setEmailAuthMode('register');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                      className="font-extrabold text-amber-700 hover:text-amber-900 underline cursor-pointer"
                    >
                      {language === 'te' ? 'ఇప్పుడే సృష్టించండి' : 'Create Account'}
                    </button>
                  </p>
                )}

                {emailAuthMode === 'register' && (
                  <p className="text-xs text-stone-600 font-medium">
                    {language === 'te' ? 'ఇప్పటికే ఖాతా ఉందా?' : 'Already have an account?'}{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setEmailAuthMode('signin');
                        setErrorMsg('');
                        setSuccessMsg('');
                      }}
                      className="font-extrabold text-amber-700 hover:text-amber-900 underline cursor-pointer"
                    >
                      {language === 'te' ? 'సైన్ ఇన్ చేయండి' : 'Sign In'}
                    </button>
                  </p>
                )}

                {emailAuthMode === 'forgot' && (
                  <button
                    type="button"
                    onClick={() => {
                      setEmailAuthMode('signin');
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:text-amber-900 hover:underline cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{language === 'te' ? 'తిరిగి సైన్ ఇన్‌కి వెళ్లండి' : 'Back to Sign In'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Security Assurance Badge */}
            <div className="pt-3 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500 font-medium">
              <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{language === 'te' ? '256-బిట్ సురక్షిత పోర్టల్' : '256-Bit Encrypted Portal'}</span>
              </div>
              <div className="flex items-center gap-2 font-semibold">
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-stone-900 transition-colors cursor-pointer hover:underline"
                >
                  {language === 'te' ? 'గోప్యత' : 'Privacy'}
                </button>
                <span>•</span>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-stone-900 transition-colors cursor-pointer hover:underline"
                >
                  {language === 'te' ? 'నిబంధనలు' : 'Terms'}
                </button>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      {/* Footer Copyright */}
      <footer className="relative z-10 w-full text-center text-[11px] sm:text-xs text-stone-500 font-medium py-1.5 sm:py-2.5">
        © {new Date().getFullYear()} APPSC GROUP 2 Aspirant Portal • Powered by AI Studio
      </footer>
    </div>
  );
}
