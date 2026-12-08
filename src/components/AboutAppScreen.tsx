import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  BookmarkCheck,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  HelpCircle,
  Languages,
  Layers,
  Mail,
  Newspaper,
  Palette,
  Shield,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppConfig } from '../types';
import {
  getStoredSupportConfig,
  SupportConfig,
  TelegramBrandIcon,
  WhatsAppBrandIcon,
} from './SupportCenterModal';

interface AboutAppScreenProps {
  isOpen: boolean;
  onClose: () => void;
  activeApp: AppConfig;
  apps?: AppConfig[];
  supportConfig?: SupportConfig;
  onOpenSupport?: () => void;
  onOpenLegal?: (type: 'privacy' | 'terms') => void;
  isDesktopMode?: boolean;
}

const EDUCATIONAL_GOALS = [
  {
    icon: Target,
    title: 'Conceptual Mastery Over Rote Study',
    description:
      'Every MCQ pairs a verified answer key with concise reasoning so aspirants understand the underlying principle behind each question.',
    cardClass: 'bg-gradient-to-br from-[#F4EEFF] to-[#E6F0FF] border-indigo-200/90',
    iconClass: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white',
  },
  {
    icon: Compass,
    title: 'Structured Daily Practice Rhythm',
    description:
      'Subjects flow cleanly into Units, Topics, Sets, and Subtopics—helping learners turn daily study hours into measurable completion.',
    cardClass: 'bg-gradient-to-br from-[#E6FAF4] to-[#E3F6FF] border-teal-200/90',
    iconClass: 'bg-gradient-to-br from-teal-600 to-emerald-600 text-white',
  },
  {
    icon: Timer,
    title: 'Real Exam-Condition Self-Testing',
    description:
      'Build custom timed mock tests with authentic positive and negative marking rules, instant scoring, and full question-by-question review.',
    cardClass: 'bg-gradient-to-br from-[#FFF4DE] to-[#FFE7D6] border-amber-200/90',
    iconClass: 'bg-gradient-to-br from-amber-600 to-orange-600 text-white',
  },
  {
    icon: Languages,
    title: 'Accessible Multilingual Preparation',
    description:
      'Study comfortably across supported Indian languages and mediums with adjustable reading scale, fonts, and daylight-friendly themes.',
    cardClass: 'bg-gradient-to-br from-[#FFEAF2] to-[#F3EAFF] border-rose-200/90',
    iconClass: 'bg-gradient-to-br from-rose-600 to-pink-600 text-white',
  },
];

const PLATFORM_FEATURES = [
  {
    icon: Layers,
    title: 'Subject, Unit & Topic Practice Arena',
    description:
      'Explore Prelims and Mains subjects directly from the Main Dashboard into focused 10-question practice sets and subtopic drills.',
    badge: 'Core Practice',
    cardClass: 'bg-gradient-to-br from-[#EEF4FF] to-[#E2EEFF] border-sky-200/90',
    iconClass: 'bg-sky-600 text-white',
  },
  {
    icon: BookOpen,
    title: 'Theory Notes & Detailed Explanations',
    description:
      'Review curated topic notes alongside step-by-step MCQ explanations to reinforce weak concepts right as you practice.',
    badge: 'Learning Resource',
    cardClass: 'bg-gradient-to-br from-[#F3ECFF] to-[#E8E2FF] border-violet-200/90',
    iconClass: 'bg-violet-600 text-white',
  },
  {
    icon: Newspaper,
    title: 'Current Affairs Studio & Magazines',
    description:
      'Stay updated with daily exam briefs, fact capsules, current affairs MCQ packs, and downloadable monthly compendiums.',
    badge: 'Updated Regularly',
    cardClass: 'bg-gradient-to-br from-[#E4FBF3] to-[#DAF6FA] border-emerald-200/90',
    iconClass: 'bg-emerald-600 text-white',
  },
  {
    icon: Sparkles,
    title: 'Custom Mock Test Generator & History',
    description:
      'Configure your own full-length, subject-wise, unit-wise, topic-wise, or current affairs mock tests with saved scores and solution reviews.',
    badge: 'Self-Assessment',
    cardClass: 'bg-gradient-to-br from-[#FFF6DF] to-[#FFECD2] border-amber-200/90',
    iconClass: 'bg-amber-600 text-white',
  },
  {
    icon: BarChart3,
    title: 'Performance Analytics & Leaderboard',
    description:
      'Monitor accuracy trends, completion percentages, weak topics, and competitive standing with clear visual scorecards.',
    badge: 'Insights',
    cardClass: 'bg-gradient-to-br from-[#FFEBF2] to-[#FCE5FF] border-pink-200/90',
    iconClass: 'bg-rose-600 text-white',
  },
  {
    icon: BookmarkCheck,
    title: 'Smart Bookmarks & Reading Controls',
    description:
      'Save important questions for targeted revision quizzes and personalize reading font size, spacing, and MCQ color themes.',
    badge: 'Personal Studio',
    cardClass: 'bg-gradient-to-br from-[#E3F7FF] to-[#EAF0FF] border-cyan-200/90',
    iconClass: 'bg-cyan-600 text-white',
  },
];

const QUALITY_COMMITMENTS = [
  {
    icon: CheckCircle2,
    title: 'Syllabus-First Organization',
    detail:
      'Subjects, units, and topics are structured directly around real competitive examination patterns for clear, distraction-free study.',
  },
  {
    icon: ShieldCheck,
    title: 'Ongoing Academic Verification',
    detail:
      'Question banks, answer explanations, and current affairs capsules are continually updated and refined for exam accuracy.',
  },
  {
    icon: Palette,
    title: 'Eye-Friendly Daylight Design',
    detail:
      'Thoughtful contrast, customizable reading typography, and responsive Desktop, Tablet, and Mobile layouts support long study sessions.',
  },
  {
    icon: Shield,
    title: 'Account & Progress Privacy',
    detail:
      'Your profile, bookmarks, custom mock tests, and exam-specific progress remain isolated, secure, and strictly under your account.',
  },
];

export default function AboutAppScreen({
  isOpen,
  onClose,
  activeApp,
  apps = [],
  supportConfig: propSupportConfig,
  onOpenSupport,
  onOpenLegal,
  isDesktopMode = false,
}: AboutAppScreenProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [liveSupportConfig, setLiveSupportConfig] = useState<SupportConfig>(
    () => propSupportConfig || getStoredSupportConfig()
  );

  useEffect(() => {
    if (propSupportConfig) {
      setLiveSupportConfig(propSupportConfig);
    }
  }, [propSupportConfig]);

  useEffect(() => {
    const syncSupport = () => setLiveSupportConfig(getStoredSupportConfig());
    window.addEventListener('support_config_updated', syncSupport);
    return () => window.removeEventListener('support_config_updated', syncSupport);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const syllabusMetrics = useMemo(() => {
    const syllabus = Array.isArray(activeApp?.syllabus) ? activeApp.syllabus : [];
    let prelimsCount = 0;
    let mainsCount = 0;
    let unitsCount = 0;
    let topicsCount = 0;

    syllabus.forEach((subj) => {
      if (!subj) return;
      if (subj.category === 'prelims' || subj.category === 'both' || !subj.category) {
        prelimsCount += 1;
      }
      if (subj.category === 'mains' || subj.category === 'both') {
        mainsCount += 1;
      }
      const units = Array.isArray(subj.units) ? subj.units : [];
      unitsCount += units.length;
      units.forEach((u) => {
        topicsCount += Array.isArray(u?.topics) ? u.topics.length : 0;
      });
    });

    return {
      subjectsCount: syllabus.length,
      prelimsCount,
      mainsCount,
      unitsCount,
      topicsCount,
    };
  }, [activeApp]);

  // Compute supported exam categories dynamically from real apps data (zero invented claims)
  const supportedExamGroups = useMemo(() => {
    const activeAppsList = (apps || []).filter((a) => a && a.isActive !== false);
    const totalApps = activeAppsList.length;
    const counts = new Map<string, { category: string; count: number; samples: string[] }>();

    activeAppsList.forEach((app) => {
      const cat = (app.examCategory || 'State & Competitive Exams').trim();
      const entry = counts.get(cat) || { category: cat, count: 0, samples: [] };
      entry.count += 1;
      if (entry.samples.length < 3 && app.name) {
        entry.samples.push(app.name);
      }
      counts.set(cat, entry);
    });

    const groups = Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const uniqueJurisdictions = new Set(
      activeAppsList.map((a) => (a.jurisdiction || a.stateName || '').trim()).filter(Boolean)
    ).size;

    return {
      totalApps,
      uniqueJurisdictions,
      groups,
    };
  }, [apps]);

  if (!isOpen || typeof document === 'undefined') return null;

  const supportConfig = liveSupportConfig;
  const cleanCountry = (supportConfig.whatsappCountryCode || '91').replace(/\D/g, '') || '91';
  const cleanPhone = (supportConfig.whatsappPhoneNumber || '9493512768').replace(/\D/g, '');
  const waHref = `https://wa.me/${cleanCountry}${cleanPhone}`;
  const formattedWa = `+${cleanCountry} ${cleanPhone}`;
  const cleanTg = (supportConfig.telegramUsername || 'DHANARAJU0').replace(/^@/, '').trim();
  const tgHref = `https://t.me/${cleanTg}`;
  const emailHref = `mailto:${supportConfig.supportEmail}`;

  const handleCopy = (value: string, key: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const categoryPalettes = [
    'from-[#EDE7FF] to-[#DFECFF] border-indigo-200 text-indigo-950',
    'from-[#DFFAF0] to-[#DCF5FF] border-teal-200 text-teal-950',
    'from-[#FFF2D6] to-[#FFE7D9] border-amber-200 text-amber-950',
    'from-[#FFE5F0] to-[#F3E7FF] border-pink-200 text-rose-950',
    'from-[#E1F3FF] to-[#E6EAFF] border-sky-200 text-sky-950',
    'from-[#E8FCE8] to-[#E0FAF5] border-emerald-200 text-emerald-950',
  ];

  const containerPositionClass = isDesktopMode
    ? 'fixed inset-y-0 right-0 left-0 lg:left-64 xl:left-[264px] z-40'
    : 'fixed inset-0 z-[10050] w-screen h-[100dvh]';

  const content = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About Learning Academy"
      className={`${containerPositionClass} bg-gradient-to-br from-[#F2ECFF] via-[#EAF4FF] to-[#FFF4E0] text-[#1E1B4B] flex flex-col overflow-hidden font-sans`}
    >
      {/* Top Sticky Daylight Bar */}
      <header className="shrink-0 bg-[#F7F4FF]/92 backdrop-blur-xl border-b border-indigo-200/80 px-4 sm:px-8 py-3 shadow-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-[#1E1B4B] border border-indigo-200 text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-2xs"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Back</span>
            </button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black tracking-tight text-[#1E1B4B] leading-tight truncate">
                About Learning Academy
              </h1>
              <p className="text-[11px] text-indigo-800/80 font-semibold truncate">
                {activeApp?.name || 'Competitive Exam Portal'} · Empowering Serious Aspirants
              </p>
            </div>
          </div>

          {onOpenSupport && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSupport();
              }}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 hover:brightness-105 text-white text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-sm"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Help &amp; Support</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-6xl mx-auto space-y-7 sm:space-y-9 pb-10">
          {/* 1. HERO INTRODUCTION & ACTIVE PORTAL SCOPE */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
          >
            <div className="lg:col-span-8 rounded-3xl bg-gradient-to-br from-[#FFF4DD] via-[#F5EEFF] to-[#DFF3FF] border border-indigo-200/90 p-6 sm:p-8 shadow-md flex flex-col justify-between gap-5 relative overflow-hidden">
              <div className="space-y-3.5 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#6D28D9] via-[#4F46E5] to-[#0284C7] text-white flex items-center justify-center shadow-md shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-black uppercase tracking-wider text-indigo-700">
                      Learning Academy
                    </p>
                    <p className="text-xs font-semibold text-slate-600 truncate">
                      Unified Competitive Examination Preparation Platform
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-black tracking-tight text-[#1E1B4B] leading-[1.16] [text-wrap:balance]">
                  Focused preparation built for clarity, consistency, and exam readiness.
                </h2>

                <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-[68ch] font-medium">
                  <strong className="font-extrabold text-[#1E1B4B]">Learning Academy</strong> is a
                  dedicated digital learning platform designed to help competitive examination
                  aspirants prepare systematically across Desktop, Tablet, and Mobile. By bringing
                  structured syllabus subjects, unit-wise MCQ practice, theory notes, daily current
                  affairs, custom mock test creation, and performance insights into one clean
                  workspace, we help learners focus completely on steady academic progress.
                </p>
              </div>

              <div className="relative z-10 pt-4 border-t border-indigo-900/10 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-bold text-indigo-950">
                <span>Active Portal: {activeApp?.name}</span>
                <span className="text-indigo-400" aria-hidden="true">
                  •
                </span>
                <span>Desktop, Mobile &amp; Tablet Ready</span>
                {supportedExamGroups.totalApps > 1 && (
                  <>
                    <span className="text-indigo-400" aria-hidden="true">
                      •
                    </span>
                    <span>{supportedExamGroups.totalApps} Exam Applications Supported</span>
                  </>
                )}
              </div>
            </div>

            {/* Active Portal Live Metrics Card */}
            <div className="lg:col-span-4 rounded-3xl bg-gradient-to-br from-[#E6FAF4] via-[#EDF5FF] to-[#F4ECFF] border border-teal-200/90 p-6 shadow-md flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-teal-800">
                  Active Exam Coverage
                </p>
                <h3 className="text-base font-black text-[#1E1B4B] mt-0.5 leading-snug">
                  {activeApp?.name || 'Current Portal'}
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/85 border border-indigo-200/70 p-3.5">
                  <p className="text-2xl font-black text-indigo-950 tabular-nums leading-none">
                    {syllabusMetrics.subjectsCount}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 mt-1">Subjects</p>
                </div>
                <div className="rounded-2xl bg-white/85 border border-teal-200/70 p-3.5">
                  <p className="text-2xl font-black text-teal-900 tabular-nums leading-none">
                    {syllabusMetrics.unitsCount}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 mt-1">Units</p>
                </div>
                <div className="rounded-2xl bg-white/85 border border-violet-200/70 p-3.5">
                  <p className="text-2xl font-black text-violet-900 tabular-nums leading-none">
                    {syllabusMetrics.topicsCount}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 mt-1">Topics</p>
                </div>
                <div className="rounded-2xl bg-white/85 border border-amber-200/70 p-3.5">
                  <p className="text-2xl font-black text-amber-800 tabular-nums leading-none">
                    {syllabusMetrics.prelimsCount}/{syllabusMetrics.mainsCount}
                  </p>
                  <p className="text-[11px] font-bold text-slate-600 mt-1">Prelims / Mains</p>
                </div>
              </div>

              <p className="text-xs text-slate-700 font-semibold leading-relaxed">
                Organized for progressive practice through the Main Dashboard and Practice Arena
                with instant answer explanations.
              </p>
            </div>
          </motion.section>

          {/* 2. MISSION & VISION */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <motion.article
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              className="rounded-3xl bg-gradient-to-br from-[#EAE5FF] via-[#F2EDFF] to-[#E1EEFF] border border-violet-300/80 p-6 sm:p-7 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-violet-700">
                    Our Mission
                  </span>
                  <h3 className="text-lg font-black text-[#1E1B4B] leading-tight">
                    Structured Learning for Every Aspirant
                  </h3>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                To make disciplined, syllabus-aligned competitive exam preparation clear,
                affordable, and accessible—giving students structured practice sets, reliable
                explanations, timely current affairs, and personalized mock tests without
                distractions.
              </p>
            </motion.article>

            <motion.article
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className="rounded-3xl bg-gradient-to-br from-[#DCF9F0] via-[#E8FAFF] to-[#FFF2DC] border border-teal-300/80 p-6 sm:p-7 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-teal-600 to-sky-600 text-white flex items-center justify-center shadow-sm shrink-0">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-black uppercase tracking-wider text-teal-800">
                    Our Vision
                  </span>
                  <h3 className="text-lg font-black text-[#1E1B4B] leading-tight">
                    Confidence Built Through Mastery
                  </h3>
                </div>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed font-medium">
                To serve as a trusted lifelong study companion across Central and State competitive
                examinations—helping aspirants transform consistent daily effort into strong
                conceptual command, exam-day composure, and meaningful public service careers.
              </p>
            </motion.article>
          </section>

          {/* 3. EDUCATIONAL GOALS */}
          <section className="space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-black uppercase tracking-wider text-indigo-700">
                Educational Philosophy
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-[#1E1B4B] tracking-tight">
                Our Core Educational Goals
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {EDUCATIONAL_GOALS.map((goal, idx) => {
                const Icon = goal.icon;
                return (
                  <motion.div
                    key={goal.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.05 * idx }}
                    className={`rounded-2xl border p-5 shadow-xs hover:shadow-md transition-all flex flex-col gap-3 ${goal.cardClass}`}
                  >
                    <div
                      className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${goal.iconClass}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="text-sm font-black text-[#1E1B4B] leading-snug">
                        {goal.title}
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {goal.description}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* 4. FEATURES & LEARNING RESOURCES */}
          <section className="space-y-4">
            <div className="space-y-1">
              <span className="text-xs font-black uppercase tracking-wider text-violet-700">
                Platform Capabilities
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-[#1E1B4B] tracking-tight">
                Features &amp; Learning Resources
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Integrated study modules working together from daily revision to custom mock
                assessment.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PLATFORM_FEATURES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.title}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.04 * idx }}
                    className={`rounded-2xl border p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-3 ${item.cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-xs shrink-0 ${item.iconClass}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-900/75 bg-white/80 px-2.5 py-1 rounded-lg border border-indigo-200/70">
                        {item.badge}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h4 className="text-sm sm:text-[15px] font-black text-[#1E1B4B] leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed font-medium">
                        {item.description}
                      </p>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </section>

          {/* 5. SUPPORTED EXAMINATIONS (DYNAMIC FROM REAL APP REGISTRY) */}
          <section className="rounded-3xl bg-gradient-to-br from-[#EFEAFF] via-[#EBF5FF] to-[#E6FAF4] border border-indigo-200/90 p-6 sm:p-7 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Examination Ecosystem
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-[#1E1B4B] tracking-tight">
                  Supported Competitive Examinations
                </h3>
                <p className="text-xs sm:text-sm text-slate-700 font-medium max-w-2xl">
                  {supportedExamGroups.totalApps > 1
                    ? `Learning Academy supports ${supportedExamGroups.totalApps} dedicated examination portals spanning Central and State recruitment boards with independent syllabus, progress, and subscription access per exam.`
                    : `Dedicated preparation portal focused on ${activeApp?.name} with structured syllabus coverage and practice tools.`}
                </p>
              </div>

              {supportedExamGroups.totalApps > 1 && (
                <div className="flex items-center gap-3 shrink-0">
                  <div className="rounded-2xl bg-white/90 border border-indigo-200 px-4 py-2.5 text-center shadow-2xs">
                    <div className="text-xl font-black text-indigo-900 tabular-nums leading-none">
                      {supportedExamGroups.totalApps}
                    </div>
                    <div className="text-[10px] font-bold text-slate-600 mt-1">Exam Portals</div>
                  </div>
                  {supportedExamGroups.uniqueJurisdictions > 1 && (
                    <div className="rounded-2xl bg-white/90 border border-teal-200 px-4 py-2.5 text-center shadow-2xs">
                      <div className="text-xl font-black text-teal-800 tabular-nums leading-none">
                        {supportedExamGroups.uniqueJurisdictions}
                      </div>
                      <div className="text-[10px] font-bold text-slate-600 mt-1">
                        States &amp; Boards
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {supportedExamGroups.groups.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {supportedExamGroups.groups.map((grp, idx) => (
                  <div
                    key={grp.category}
                    className={`rounded-2xl border bg-gradient-to-br p-4 shadow-2xs space-y-1.5 ${
                      categoryPalettes[idx % categoryPalettes.length]
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs sm:text-sm font-black truncate">{grp.category}</h4>
                      <span className="text-[11px] font-black bg-white/80 px-2 py-0.5 rounded-lg tabular-nums shrink-0">
                        {grp.count}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80 font-semibold line-clamp-2 leading-snug">
                      {grp.samples.join(' · ')}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-white/85 border border-indigo-200 p-4 flex items-center gap-3">
                <Award className="w-5 h-5 text-indigo-600 shrink-0" />
                <p className="text-xs sm:text-sm font-bold text-[#1E1B4B]">
                  Active Examination: {activeApp?.name}
                </p>
              </div>
            )}
          </section>

          {/* 6. QUALITY COMMITMENT & EXISTING OFFICIAL CONTACT INFORMATION */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Quality Commitment */}
            <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#FFF7E6] via-[#FFFDF7] to-[#F3ECFF] border border-amber-200/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-5">
              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-wider text-amber-800">
                  Standards &amp; Trust
                </span>
                <h3 className="text-lg sm:text-xl font-black text-[#1E1B4B]">
                  Our Quality Commitment
                </h3>
                <p className="text-xs text-slate-600 font-medium">
                  Core principles guiding every curriculum update, mock tool, and release.
                </p>
              </div>

              <div className="space-y-3">
                {QUALITY_COMMITMENTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl bg-white/80 border border-amber-200/70 p-3.5 flex items-start gap-3"
                    >
                      <div className="h-8 w-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="space-y-0.5">
                        <h4 className="text-xs sm:text-sm font-black text-[#1E1B4B]">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed font-medium">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {onOpenLegal && (
                <div className="pt-3 border-t border-amber-200/70 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegal('privacy');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-900 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Privacy Policy</span>
                  </button>
                  <span className="text-amber-400" aria-hidden="true">
                    •
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegal('terms');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-900 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Terms &amp; Conditions</span>
                  </button>
                </div>
              )}
            </div>

            {/* Official Contact Information (Strictly from Existing Support Configuration) */}
            <div className="lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#E2F4FF] via-[#F2EEFF] to-[#E3FAF2] border border-sky-200/90 p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-xs font-black uppercase tracking-wider text-sky-800">
                    Connect With Us
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-[#1E1B4B]">
                    Official Contact Information
                  </h3>
                  <p className="text-xs text-slate-600 font-medium">
                    Reach our verified support channels for academic feedback, subscriptions, or
                    account assistance.
                  </p>
                </div>

                {onOpenSupport && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSupport();
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-xs font-extrabold text-sky-900 transition-colors cursor-pointer shrink-0 shadow-2xs"
                  >
                    Help Desk →
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {supportConfig.emailEnabled && supportConfig.supportEmail && (
                  <div className="rounded-2xl bg-white/88 border border-sky-200/80 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                        <Mail className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 font-bold">Official Email</p>
                        <a
                          href={emailHref}
                          className="text-xs sm:text-sm font-black text-[#1E1B4B] hover:text-indigo-700 truncate block"
                        >
                          {supportConfig.supportEmail}
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(supportConfig.supportEmail, 'email')}
                      className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedField === 'email' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}

                {supportConfig.whatsappEnabled && cleanPhone && (
                  <div className="rounded-2xl bg-white/88 border border-emerald-200/80 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <WhatsAppBrandIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 font-bold">WhatsApp Support</p>
                        <p className="text-xs sm:text-sm font-black text-[#1E1B4B] tabular-nums truncate">
                          {formattedWa}
                        </p>
                      </div>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-105 text-white text-xs font-bold flex items-center gap-1 shrink-0 shadow-2xs"
                    >
                      <span>Chat</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {supportConfig.telegramEnabled && cleanTg && (
                  <div className="rounded-2xl bg-white/88 border border-sky-200/80 p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                        <TelegramBrandIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 font-bold">Telegram Channel</p>
                        <p className="text-xs sm:text-sm font-black text-[#1E1B4B] truncate">
                          @{cleanTg}
                        </p>
                      </div>
                    </div>
                    <a
                      href={tgHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-sky-600 to-blue-600 hover:brightness-105 text-white text-xs font-bold flex items-center gap-1 shrink-0 shadow-2xs"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>

              {supportConfig.supportAnnouncement && (
                <p className="pt-3 border-t border-sky-200/80 text-xs text-slate-700 font-semibold leading-relaxed">
                  {supportConfig.supportAnnouncement}
                </p>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Compact Footer */}
      <footer className="shrink-0 bg-[#F7F4FF]/95 border-t border-indigo-200/80 px-4 sm:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <p className="text-xs text-slate-600 font-semibold truncate">
            Learning Academy · {activeApp?.name}
            {supportConfig.supportEmail ? ` · ${supportConfig.supportEmail}` : ''}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-[#1E1B4B] border border-indigo-200 text-xs font-extrabold transition-colors cursor-pointer shrink-0 shadow-2xs"
          >
            Done
          </button>
        </div>
      </footer>
    </div>
  );

  return isDesktopMode ? content : createPortal(content, document.body);
}
