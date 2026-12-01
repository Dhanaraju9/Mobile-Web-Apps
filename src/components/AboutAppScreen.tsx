import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  FileText,
  HelpCircle,
  Mail,
  Shield,
} from 'lucide-react';
import { AppConfig } from '../types';
import {
  SupportConfig,
  TelegramBrandIcon,
  WhatsAppBrandIcon,
} from './SupportCenterModal';

interface AboutAppScreenProps {
  isOpen: boolean;
  onClose: () => void;
  activeApp: AppConfig;
  supportConfig: SupportConfig;
  onOpenSupport?: () => void;
  onOpenLegal?: (type: 'privacy' | 'terms') => void;
}

const CORE_CAPABILITIES = [
  {
    index: '01.',
    title: 'Complete Prelims & Mains Syllabus',
    description:
      'Switch effortlessly between Prelims and Mains subjects with hierarchical Unit, Topic, Set, and Subtopic practice built directly around the official exam syllabus.',
  },
  {
    index: '02.',
    title: 'Timed Mock Tests & Marking Rules',
    description:
      'Simulate real examination pressure with full-length and subject mock tests featuring authentic scoring, negative marking rules, and instant solution review.',
  },
  {
    index: '03.',
    title: 'Verified Explanations & Theory Notes',
    description:
      'Every practice question pairs the verified answer key with clear conceptual reasoning and focused study notes so every attempt strengthens recall.',
  },
  {
    index: '04.',
    title: 'Curated Current Affairs Capsules',
    description:
      'Stay exam-ready with structured national, state, economy, and policy briefs filtered strictly for high-yield competitive exam relevance.',
  },
  {
    index: '05.',
    title: 'Personal Bookmarks & Analytics',
    description:
      'Bookmark challenging questions in one tap for targeted revision while tracking completion progress, accuracy trends, and subject readiness.',
  },
  {
    index: '06.',
    title: 'Distraction-Free Reading Studio',
    description:
      'Personalize typography, reading text sizes, line spacing, and comfortable light themes tailored for long, eye-friendly preparation sessions.',
  },
];

const STUDY_WORKFLOW = [
  {
    step: 'Step 1',
    title: 'Master Syllabus Sets',
    description:
      'Pick any Prelims or Mains subject, review concise theory notes, and complete structured 10-question practice sets with immediate explanations.',
  },
  {
    step: 'Step 2',
    title: 'Benchmark with Mocks',
    description:
      'Attempt timed mock tests under official exam marking rules to sharpen speed, accuracy, and question selection strategy.',
  },
  {
    step: 'Step 3',
    title: 'Revise High-Priority Gaps',
    description:
      'Use saved bookmarks and unit-level completion metrics to revisit missed concepts and lock in retention before exam day.',
  },
];

const QUALITY_COMMITMENTS = [
  {
    title: 'Official Syllabus Alignment',
    detail: 'Subjects, units, and topics are structured to mirror real competitive exam papers.',
  },
  {
    title: 'Continuous Academic Review',
    detail: 'Flagged questions, answer keys, and current affairs briefs are actively verified and refined.',
  },
  {
    title: 'Secure Progress & Privacy',
    detail: 'Your account identity, bookmarks, and study history remain private and protected.',
  },
];

export default function AboutAppScreen({
  isOpen,
  onClose,
  activeApp,
  supportConfig,
  onOpenSupport,
  onOpenLegal,
}: AboutAppScreenProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);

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

  if (!isOpen || typeof document === 'undefined') return null;

  const cleanCountry = (supportConfig.whatsappCountryCode || '91').replace(/\D/g, '') || '91';
  const cleanPhone = (supportConfig.whatsappPhoneNumber || '9493512768').replace(/\D/g, '');
  const waHref = `https://wa.me/${cleanCountry}${cleanPhone}`;
  const formattedWa = `+${cleanCountry} ${cleanPhone}`;
  const cleanTg = (supportConfig.telegramUsername || 'DHANARAJU0').replace(/^@/, '').trim();
  const tgHref = `https://t.me/${cleanTg}`;
  const emailHref = `mailto:${supportConfig.supportEmail}`;

  const appMonogram = activeApp.id.includes('tspsc')
    ? 'TS'
    : activeApp.id.includes('andhra-pradesh') || activeApp.id === 'india-psc'
    ? 'AP'
    : (activeApp.name || 'EX').substring(0, 2).toUpperCase();

  const handleCopy = (value: string, key: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`About ${activeApp.name}`}
      className="fixed inset-0 z-[10050] w-screen h-[100dvh] bg-gradient-to-br from-[#DFEBFF] via-[#EFE6FF] to-[#DFF3FD] text-[#1F1A14] flex flex-col overflow-hidden font-sans"
    >
      {/* Compact Full-Screen Top Bar */}
      <header className="shrink-0 bg-[#EAEFFF]/95 backdrop-blur-md border-b border-indigo-200/80 px-4 sm:px-8 py-2.5 sm:py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#F1E6D2] text-[#2C2013] border border-[#E2D2B4] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              aria-label="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black tracking-tight text-[#1F1A14] leading-tight truncate">
                About {activeApp.name}
              </h1>
              <p className="text-[11px] text-[#7A6650] font-medium truncate">
                Exam Preparation Platform · Release 2.4.0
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
              className="px-3.5 py-1.5 rounded-lg bg-[#2C2013] hover:bg-[#3F2E1B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Help & Support</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Full-Screen Scrollable Editorial Canvas */}
      <main className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-8 py-6 sm:py-8">
        <div className="max-w-5xl mx-auto space-y-8 sm:space-y-10 pb-8">
          {/* 1. Editorial Overview & Live Curriculum Scope */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between bg-white rounded-2xl border border-[#E6DAC2] p-6 sm:p-7 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div
                    className="h-11 w-11 rounded-xl text-white flex items-center justify-center font-black text-sm shrink-0"
                    style={{ backgroundColor: activeApp.accentColor || '#B8860B' }}
                  >
                    {appMonogram}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#8A641B] truncate">
                      {activeApp.name}
                    </p>
                    <p className="text-[11px] text-[#7A6650]">
                      Dedicated Prelims & Mains Study Companion
                    </p>
                  </div>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#1F1A14] leading-[1.18] [text-wrap:balance]">
                  Built for disciplined syllabus mastery and real exam readiness.
                </h2>

                <p className="text-sm text-[#4A3B2C] leading-relaxed max-w-[65ch]">
                  <strong className="font-bold text-[#1F1A14]">{activeApp.name}</strong> brings structured syllabus practice, timed mock tests, curated daily current affairs, and personal revision analytics into one calm, focused preparation environment. Every module is organized to help serious aspirants build conceptual clarity and exam-day accuracy without clutter.
                </p>
              </div>

              <div className="pt-4 border-t border-[#EFE5D2] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E5A48] font-medium">
                <span>Prelims & Mains Ready</span>
                <span aria-hidden="true">·</span>
                <span>Official Marking Rules</span>
                <span aria-hidden="true">·</span>
                <span>Cloud-Synced Study Progress</span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E6DAC2] p-6 sm:p-7 flex flex-col justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#8A641B]">
                  Curriculum Scope
                </p>
                <h3 className="text-base font-bold text-[#1F1A14]">
                  Active syllabus coverage in this portal
                </h3>
              </div>

              <div className="grid grid-cols-2 border-y border-[#EFE5D2] divide-x divide-[#EFE5D2] my-5">
                <div className="py-4 pr-4 space-y-1 border-b border-[#EFE5D2]">
                  <p className="text-2xl sm:text-3xl font-black text-[#1F1A14] tabular-nums leading-none">
                    {syllabusMetrics.subjectsCount}
                  </p>
                  <p className="text-xs text-[#6E5A48] font-medium">
                    Syllabus Subjects
                  </p>
                </div>

                <div className="py-4 pl-4 space-y-1 border-b border-[#EFE5D2]">
                  <p className="text-2xl sm:text-3xl font-black text-[#1F1A14] tabular-nums leading-none">
                    {syllabusMetrics.unitsCount}
                  </p>
                  <p className="text-xs text-[#6E5A48] font-medium">
                    Structured Units
                  </p>
                </div>

                <div className="py-4 pr-4 space-y-1">
                  <p className="text-2xl sm:text-3xl font-black text-[#1F1A14] tabular-nums leading-none">
                    {syllabusMetrics.topicsCount}
                  </p>
                  <p className="text-xs text-[#6E5A48] font-medium">
                    Focused Topics
                  </p>
                </div>

                <div className="py-4 pl-4 space-y-1">
                  <p className="text-2xl sm:text-3xl font-black text-[#1F1A14] tabular-nums leading-none">
                    {syllabusMetrics.prelimsCount} / {syllabusMetrics.mainsCount}
                  </p>
                  <p className="text-xs text-[#6E5A48] font-medium">
                    Prelims / Mains Split
                  </p>
                </div>
              </div>

              <p className="text-xs text-[#6E5A48] leading-relaxed">
                Organized into 10-question focused practice sets with instant explanations and unit-wise completion tracking.
              </p>
            </div>
          </section>

          {/* 2. Core Learning Capabilities */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-[#E6DAC2]">
              <div>
                <h3 className="text-lg sm:text-xl font-black text-[#1F1A14] tracking-tight">
                  Everything crafted for your preparation
                </h3>
                <p className="text-xs sm:text-sm text-[#6E5A48]">
                  Six focused study pillars working together from daily revision to full-length testing.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CORE_CAPABILITIES.map((item) => (
                <article
                  key={item.index}
                  className="bg-white rounded-2xl border border-[#E6DAC2] p-5 flex flex-col justify-between space-y-2.5"
                >
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-[#9A6B13] tabular-nums">
                      {item.index}
                    </span>
                    <h4 className="text-sm sm:text-[15px] font-bold text-[#1F1A14] leading-snug">
                      {item.title}
                    </h4>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#5C4A38] leading-relaxed">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* 3. How Aspirants Study Here */}
          <section className="bg-white rounded-2xl border border-[#E6DAC2] p-6 sm:p-7 space-y-5">
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-black text-[#1F1A14] tracking-tight">
                Designed around a proven three-step study rhythm
              </h3>
              <p className="text-xs sm:text-sm text-[#6E5A48]">
                A simple cycle that turns daily study time into measurable exam performance.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-[#EFE5D2] pt-2">
              {STUDY_WORKFLOW.map((phase, idx) => (
                <div
                  key={phase.step}
                  className={`space-y-1.5 ${idx === 0 ? 'md:pr-6' : idx === 1 ? 'md:px-6' : 'md:pl-6'}`}
                >
                  <p className="text-xs font-bold text-[#9A6B13]">{phase.step}</p>
                  <h4 className="text-sm font-bold text-[#1F1A14]">{phase.title}</h4>
                  <p className="text-xs text-[#5C4A38] leading-relaxed">
                    {phase.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Quality Commitments & Official Support Desk */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E6DAC2] p-6 flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-black text-[#1F1A14]">
                  Standards & Trust
                </h3>
                <p className="text-xs text-[#6E5A48]">
                  Principles guiding every syllabus update and platform release.
                </p>
              </div>

              <div className="divide-y divide-[#EFE5D2]">
                {QUALITY_COMMITMENTS.map((item) => (
                  <div key={item.title} className="py-3 first:pt-1 last:pb-1 space-y-0.5">
                    <h4 className="text-xs sm:text-sm font-bold text-[#1F1A14]">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#5C4A38] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>

              {onOpenLegal && (
                <div className="pt-3 border-t border-[#EFE5D2] flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegal('privacy');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C2013] hover:text-[#9A6B13] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Privacy Policy</span>
                  </button>
                  <span className="text-[#D4C3A3]" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegal('terms');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2C2013] hover:text-[#9A6B13] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Terms & Conditions</span>
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E6DAC2] p-6 flex flex-col justify-between space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-base font-black text-[#1F1A14]">
                    Official Support Desk
                  </h3>
                  <p className="text-xs text-[#6E5A48]">
                    Direct assistance for subscriptions, content feedback, or account help.
                  </p>
                </div>

                {onOpenSupport && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSupport();
                    }}
                    className="text-xs font-bold text-[#9A6B13] hover:text-[#6E4B0C] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open Desk →
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#EFE5D2]">
                {supportConfig.emailEnabled && (
                  <div className="py-3 first:pt-1 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Mail className="w-4 h-4 text-[#9A6B13] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#7A6650] font-medium">Email Support</p>
                        <a
                          href={emailHref}
                          className="text-xs sm:text-sm font-bold text-[#1F1A14] hover:text-[#9A6B13] truncate block"
                        >
                          {supportConfig.supportEmail}
                        </a>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(supportConfig.supportEmail, 'email')}
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2D2B4] bg-[#FAF6EE] hover:bg-[#F1E6D2] text-[#2C2013] text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {copiedField === 'email' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedField === 'email' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                )}

                {supportConfig.whatsappEnabled && (
                  <div className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <WhatsAppBrandIcon className="w-4 h-4 text-[#15803D] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#7A6650] font-medium">WhatsApp Concierge</p>
                        <p className="text-xs sm:text-sm font-bold text-[#1F1A14] tabular-nums truncate">
                          {formattedWa}
                        </p>
                      </div>
                    </div>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2D2B4] bg-[#FAF6EE] hover:bg-[#F1E6D2] text-[#2C2013] text-[11px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <span>Chat</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {supportConfig.telegramEnabled && (
                  <div className="py-3 last:pb-1 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <TelegramBrandIcon className="w-4 h-4 text-[#0369A1] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#7A6650] font-medium">Telegram Updates</p>
                        <p className="text-xs sm:text-sm font-bold text-[#1F1A14] truncate">
                          @{cleanTg}
                        </p>
                      </div>
                    </div>
                    <a
                      href={tgHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2D2B4] bg-[#FAF6EE] hover:bg-[#F1E6D2] text-[#2C2013] text-[11px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              <p className="pt-3 border-t border-[#EFE5D2] text-[11px] text-[#7A6650]">
                {supportConfig.supportAnnouncement || 'Priority aspirant support for exam and account queries.'}
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Compact Footer Bar */}
      <footer className="shrink-0 bg-white border-t border-[#E6DAC2] px-4 sm:px-8 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#7A6650] font-medium truncate">
            {activeApp.name} · Release 2.4.0 · {supportConfig.supportEmail}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#FAF6EE] hover:bg-[#F1E6D2] text-[#2C2013] border border-[#E2D2B4] text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </footer>
    </div>,
    document.body
  );
}
