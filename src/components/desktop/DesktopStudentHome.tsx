import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Sparkles, 
  Award, 
  Globe, 
  Bookmark, 
  ArrowRight, 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  CheckCircle2, 
  Flame, 
  Layers,
  ChevronDown
} from 'lucide-react';
import { AppConfig, Question, Poster, CurrentAffairsItem, SubscriptionPackage } from '../../types';
import { defaultCuratedPosters } from '../../lib/defaultData';
import { 
  getCuratedSubjectImage, 
  getBrightCardTheme, 
  SmartCardImage, 
  ReferenceStatStrip, 
  computeSetsFromQuestions, 
  computeTopicCompletionPercentage 
} from '../../lib/subjectVisuals';

interface DesktopStudentHomeProps {
  activeApp: AppConfig;
  apps?: AppConfig[];
  questions: Question[];
  posters: Poster[];
  currentAffairs: CurrentAffairsItem[];
  subscriptions: SubscriptionPackage[];
  onSelectSubtopic: (subjectId: string, unitId: string, topicId: string, subtopic: string) => void;
  onSelectSubject?: (subjectId: string) => void;
  onOpenCheckout: (pack: SubscriptionPackage) => void;
  onOpenSubscriptionPlans?: () => void;
  onNavigateToCurrentAffairs: () => void;
  onNavigateToMockTests?: () => void;
  onNavigateToBookmarks?: () => void;
  onOpenGenerator?: () => void;
  selectedLanguage: string;
}

export default function DesktopStudentHome({
  activeApp,
  apps = [],
  questions = [],
  posters = [],
  currentAffairs = [],
  subscriptions = [],
  onSelectSubtopic,
  onSelectSubject,
  onOpenCheckout,
  onOpenSubscriptionPlans,
  onNavigateToCurrentAffairs,
  onNavigateToMockTests,
  onNavigateToBookmarks,
  onOpenGenerator,
  selectedLanguage,
}: DesktopStudentHomeProps) {
  const examPrefix = (activeApp?.name || 'Exam').split(' ')[0] || 'Exam';
  const syllabusList = activeApp?.syllabus || [];

  // 1. Curated high-resolution fallback photography for promotional banner slides
  const PREMIUM_POSTER_FALLBACK_IMAGES = useMemo(
    () => [
      'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1600&q=85',
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1600&q=85',
      'https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=1600&q=85',
      'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=1600&q=85',
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1600&q=85',
      'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1600&q=85',
    ],
    []
  );

  // 2. Distinct vibrant daylight editorial color palettes per slide (zero dark/dull backgrounds)
  const PREMIUM_POSTER_THEMES = useMemo(
    () => [
      {
        baseBg: 'from-[#2563EB] via-[#3B82F6] to-[#06B6D4]',
        scrimClass: 'bg-gradient-to-t from-[#1D4ED8]/85 via-[#2563EB]/50 to-transparent lg:bg-gradient-to-r lg:from-[#1D4ED8]/90 lg:via-[#2563EB]/55 lg:to-[#06B6D4]/15',
        badge: 'from-amber-200 via-amber-300 to-yellow-300 text-slate-950',
      },
      {
        baseBg: 'from-[#059669] via-[#10B981] to-[#0EA5E9]',
        scrimClass: 'bg-gradient-to-t from-[#047857]/85 via-[#059669]/50 to-transparent lg:bg-gradient-to-r lg:from-[#047857]/90 lg:via-[#0D9488]/55 lg:to-[#0EA5E9]/15',
        badge: 'from-emerald-100 via-amber-200 to-yellow-200 text-emerald-950',
      },
      {
        baseBg: 'from-[#4F46E5] via-[#6366F1] to-[#38BDF8]',
        scrimClass: 'bg-gradient-to-t from-[#4338CA]/85 via-[#4F46E5]/50 to-transparent lg:bg-gradient-to-r lg:from-[#4338CA]/90 lg:via-[#4F46E5]/55 lg:to-[#38BDF8]/15',
        badge: 'from-sky-200 via-cyan-200 to-amber-200 text-slate-950',
      },
      {
        baseBg: 'from-[#E11D48] via-[#F43F5E] to-[#F59E0B]',
        scrimClass: 'bg-gradient-to-t from-[#BE123C]/85 via-[#E11D48]/50 to-transparent lg:bg-gradient-to-r lg:from-[#BE123C]/90 lg:via-[#E11D48]/55 lg:to-[#F59E0B]/15',
        badge: 'from-amber-100 via-amber-200 to-orange-200 text-rose-950',
      },
      {
        baseBg: 'from-[#7C3AED] via-[#8B5CF6] to-[#F59E0B]',
        scrimClass: 'bg-gradient-to-t from-[#6D28D9]/85 via-[#7C3AED]/50 to-transparent lg:bg-gradient-to-r lg:from-[#6D28D9]/90 lg:via-[#7C3AED]/55 lg:to-[#F59E0B]/15',
        badge: 'from-yellow-100 via-amber-200 to-amber-300 text-purple-950',
      },
      {
        baseBg: 'from-[#0284C7] via-[#0EA5E9] to-[#EAB308]',
        scrimClass: 'bg-gradient-to-t from-[#0369A1]/85 via-[#0284C7]/50 to-transparent lg:bg-gradient-to-r lg:from-[#0369A1]/90 lg:via-[#0284C7]/55 lg:to-[#EAB308]/15',
        badge: 'from-amber-200 via-yellow-200 to-amber-300 text-slate-950',
      },
    ],
    []
  );

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [failedFallbackImages, setFailedFallbackImages] = useState<Record<string, boolean>>({});

  // Memoized resolution of posters with active app matching and graceful curated fallback
  const appPosters = useMemo(() => {
    const now = new Date();
    const activeAppId = activeApp?.id || 'andhra-pradesh-appsc-group-2';

    const liveCustomPosters = (posters || []).filter(p => {
      if (!p || !p.title) return false;
      const pAppIds = Array.isArray(p.appIds) ? p.appIds : [];
      const isTargeted = pAppIds.length === 0 || pAppIds.includes(activeAppId) || pAppIds.includes('all');
      if (!isTargeted) return false;
      if (p.status === 'disabled' || p.status === 'draft') return false;
      
      const start = p.startDate ? new Date(p.startDate) : null;
      const end = p.endDate ? new Date(p.endDate) : null;
      
      const isStartValid = start && !isNaN(start.getTime());
      const isEndValid = end && !isNaN(end.getTime());
      
      if (isStartValid && now < start!) return false;
      if (isEndValid && now > end!) return false;
      
      return true;
    });

    if (liveCustomPosters.length > 0) return liveCustomPosters;

    const fallbackList = (defaultCuratedPosters || []).filter(p => {
      const pAppIds = p.appIds || [];
      return pAppIds.includes('all') || pAppIds.includes(activeAppId);
    });

    return fallbackList.length > 0 ? fallbackList : defaultCuratedPosters || [];
  }, [posters, activeApp?.id]);

  // Eagerly preload poster images in the browser cache
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urls = new Set<string>();
    appPosters.forEach((p, idx) => {
      if (p?.imageUrl) urls.add(p.imageUrl);
      urls.add(PREMIUM_POSTER_FALLBACK_IMAGES[idx % PREMIUM_POSTER_FALLBACK_IMAGES.length]);
    });
    urls.forEach((src) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = src;
    });
  }, [appPosters, PREMIUM_POSTER_FALLBACK_IMAGES]);

  // Poster Carousel State
  const [[posterStep, slideDirection], setPosterSlide] = useState<[number, number]>([0, 1]);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);

  const activePosterIdx = appPosters.length > 0
    ? ((posterStep % appPosters.length) + appPosters.length) % appPosters.length
    : 0;

  const goToNextPoster = useCallback(() => {
    if (appPosters.length <= 1) return;
    setPosterSlide(([prev]) => [prev + 1, 1]);
  }, [appPosters.length]);

  const goToPrevPoster = useCallback(() => {
    if (appPosters.length <= 1) return;
    setPosterSlide(([prev]) => [prev - 1, -1]);
  }, [appPosters.length]);

  // Auto-advance poster every 5 seconds unless hovered
  useEffect(() => {
    if (appPosters.length <= 1 || isCarouselHovered) return;
    const interval = setInterval(() => {
      setPosterSlide(([prev]) => [prev + 1, 1]);
    }, 5000);
    return () => clearInterval(interval);
  }, [appPosters.length, isCarouselHovered]);

  // 3. Prelims vs Mains Stage Filter
  const [subjectFilter, setSubjectFilter] = useState<'prelims' | 'mains'>('prelims');
  const subjectsSectionRef = useRef<HTMLDivElement | null>(null);

  const prelimsSubjects = useMemo(
    () => syllabusList.filter(subj => subj && (subj.category === 'prelims' || subj.category === 'both' || !subj.category)),
    [syllabusList]
  );

  const mainsSubjects = useMemo(
    () => syllabusList.filter(subj => subj && (subj.category === 'mains' || subj.category === 'both')),
    [syllabusList]
  );

  useEffect(() => {
    if (prelimsSubjects.length === 0 && mainsSubjects.length > 0) {
      setSubjectFilter('mains');
    } else if (prelimsSubjects.length > 0 && subjectFilter === 'mains' && mainsSubjects.length === 0) {
      setSubjectFilter('prelims');
    }
  }, [activeApp?.id, prelimsSubjects.length, mainsSubjects.length]);

  const filteredSubjects = subjectFilter === 'prelims' ? prelimsSubjects : mainsSubjects;

  const focusSubjectsStage = (stage: 'prelims' | 'mains') => {
    setSubjectFilter(stage);
    subjectsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // 4. Precalculated Subject MCQ Counts and Stats (O(N) calculation)
  const subjectQuestionsCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    if (!questions || !activeApp?.syllabus) return map;

    const lookups = (activeApp.syllabus || []).map(s => ({
      id: s.id,
      name: s.name,
      unitIds: new Set((s.units || []).map((u: any) => u?.id).filter(Boolean)),
      topicIds: new Set((s.units || []).flatMap((u: any) => (u?.topics || []).map((t: any) => t?.id).filter(Boolean)))
    }));

    (questions || []).forEach(q => {
      if (!q || (activeApp?.id && q.appId && q.appId !== activeApp.id)) return;
      for (let i = 0; i < lookups.length; i++) {
        const subj = lookups[i];
        if ((q.subjectId && (q.subjectId === subj.id || q.subjectId === subj.name)) ||
            (q.unitId && subj.unitIds.has(q.unitId)) ||
            (q.topicId && subj.topicIds.has(q.topicId))) {
          map[subj.id] = (map[subj.id] || 0) + 1;
          break;
        }
      }
    });

    return map;
  }, [questions, activeApp]);

  const subjectStatsMap = useMemo(() => {
    const stats: Record<string, { mcqsCount: number; setsCount: number; completionPct: number }> = {};
    if (!activeApp?.syllabus) return stats;

    const appId = activeApp.id || '';
    const validQuestions = (questions || []).filter(
      (q) => q && (!appId || !q.appId || q.appId === appId || q.appId === 'all')
    );

    const byTopic: Record<string, Question[]> = {};
    const byUnitDirect: Record<string, Question[]> = {};
    const bySubjectDirect: Record<string, Question[]> = {};

    validQuestions.forEach((q) => {
      if (q.topicId) {
        if (!byTopic[q.topicId]) byTopic[q.topicId] = [];
        byTopic[q.topicId].push(q);
      } else if (q.unitId) {
        if (!byUnitDirect[q.unitId]) byUnitDirect[q.unitId] = [];
        byUnitDirect[q.unitId].push(q);
      } else if (q.subjectId) {
        if (!bySubjectDirect[q.subjectId]) bySubjectDirect[q.subjectId] = [];
        bySubjectDirect[q.subjectId].push(q);
      }
    });

    (activeApp.syllabus || []).forEach((subj: any) => {
      if (!subj) return;
      const units = Array.isArray(subj.units) ? subj.units : [];
      let setsCount = computeSetsFromQuestions(bySubjectDirect[subj.id] || []);
      let topicPctSum = 0;
      let topicCountForPct = 0;

      units.forEach((u: any) => {
        if (!u) return;
        setsCount += computeSetsFromQuestions(byUnitDirect[u.id] || []);
        const topics = Array.isArray(u.topics) ? u.topics : [];
        topics.forEach((t: any) => {
          if (!t) return;
          const tQuestions = byTopic[t.id] || [];
          setsCount += computeSetsFromQuestions(tQuestions);
          topicPctSum += computeTopicCompletionPercentage(appId, subj.id, u.id, t, tQuestions);
          topicCountForPct++;
        });
      });

      const mcqsCount = subjectQuestionsCountMap[subj.id] || 0;
      if (setsCount === 0 && mcqsCount > 0) {
        setsCount = Math.ceil(mcqsCount / 10);
      }
      const completionPct = topicCountForPct > 0 ? Math.round(topicPctSum / topicCountForPct) : 0;

      stats[subj.id] = { mcqsCount, setsCount, completionPct };
    });

    return stats;
  }, [questions, activeApp, selectedLanguage, subjectQuestionsCountMap]);

  // Dynamic Total Questions Count
  const totalQuestionsCount = questions.length;

  // Handle card launch
  const handleStartCard = (subjectId: string) => {
    try {
      if (activeApp?.id) {
        localStorage.removeItem(`syllabus_selected_unit_id_${activeApp.id}`);
        localStorage.removeItem(`syllabus_selected_topic_for_subtopics_${activeApp.id}`);
      }
    } catch (e) {}

    if (onSelectSubject) {
      onSelectSubject(subjectId);
    } else {
      onSelectSubtopic(subjectId, '', '', 'General Practice');
    }
  };

  // Helper to handle poster click and redirect to the concerned page
  const handlePosterClick = (poster: Poster) => {
    if (!poster) return;

    if (poster.targetType === 'prelims') {
      focusSubjectsStage('prelims');
      return;
    }
    if (poster.targetType === 'mains') {
      focusSubjectsStage('mains');
      return;
    }
    if (poster.targetType === 'current-affairs') {
      onNavigateToCurrentAffairs();
      return;
    }
    if (poster.targetType === 'mock-tests') {
      if (onNavigateToMockTests) {
        onNavigateToMockTests();
      } else if (onOpenGenerator) {
        onOpenGenerator();
      }
      return;
    }
    if (poster.targetType === 'bookmarks') {
      if (onNavigateToBookmarks) {
        onNavigateToBookmarks();
      }
      return;
    }
    if (poster.targetType === 'subscription') {
      if (onOpenSubscriptionPlans) {
        onOpenSubscriptionPlans();
      } else if (subscriptions.length > 0) {
        onOpenCheckout(subscriptions[0]);
      }
      return;
    }

    focusSubjectsStage('prelims');
  };

  const getPosterCtaLabel = (poster: Poster) => {
    if (!poster) return 'Explore Now';
    if (poster.ctaText && poster.ctaText.trim()) return poster.ctaText.trim();
    if (poster.targetType === 'current-affairs') return 'Open Current Affairs';
    if (poster.targetType === 'mock-tests') return 'Attempt Mock Test';
    if (poster.targetType === 'bookmarks') return 'View Bookmarks';
    if (poster.targetType === 'subscription') return 'View Plans & Offers';
    if (poster.targetType === 'prelims') return 'Explore Prelims Syllabus';
    if (poster.targetType === 'mains') return 'Explore Mains Syllabus';
    return 'Explore Now';
  };

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-16 font-sans">
      
      {/* 1. TOP PROMOTIONAL POSTERS BANNER CAROUSEL (BIGGER, WIDER, EXPANSIVE FOR DESKTOP) */}
      <div className="space-y-3">
        {appPosters.length > 0 ? (
          <div
            onMouseEnter={() => setIsCarouselHovered(true)}
            onMouseLeave={() => setIsCarouselHovered(false)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goToPrevPoster();
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                goToNextPoster();
              }
            }}
            className="relative group w-full focus:outline-none focus:ring-2 focus:ring-purple-500/50 rounded-3xl"
            aria-label="Promotional Carousel"
          >
            {/* Hidden preloader for instant slide render */}
            <div className="pointer-events-none opacity-0 absolute w-px h-px overflow-hidden" aria-hidden="true">
              {appPosters.map((p, idx) => {
                const fallbackImg = PREMIUM_POSTER_FALLBACK_IMAGES[idx % PREMIUM_POSTER_FALLBACK_IMAGES.length];
                const preloadSrc = p.imageUrl && !failedImages[p.id] ? p.imageUrl : fallbackImg;
                return (
                  <img
                    key={`preload-${p.id || idx}`}
                    src={preloadSrc}
                    alt=""
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                );
              })}
            </div>

            {(() => {
              const activeTheme = PREMIUM_POSTER_THEMES[activePosterIdx % PREMIUM_POSTER_THEMES.length];
              return (
                <div
                  className={`relative h-[240px] sm:h-[300px] md:h-[350px] lg:h-[390px] xl:h-[430px] w-full overflow-hidden rounded-3xl shadow-xl shadow-indigo-950/10 border border-white/40 ring-1 ring-slate-200/80 bg-gradient-to-r ${activeTheme.baseBg} select-none`}
                >
                  <AnimatePresence initial={false} custom={slideDirection}>
                    <motion.div
                      key={posterStep}
                      custom={slideDirection}
                      variants={{
                        enter: (dir: number) => ({
                          x: dir >= 0 ? '100%' : '-100%',
                          opacity: 1,
                        }),
                        center: {
                          x: '0%',
                          opacity: 1,
                        },
                        exit: (dir: number) => ({
                          x: dir >= 0 ? '-100%' : '100%',
                          opacity: 1,
                        }),
                      }}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{
                        x: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
                      }}
                      className="absolute inset-0 w-full h-full will-change-transform"
                    >
                      {(() => {
                        const slideIdx = ((posterStep % appPosters.length) + appPosters.length) % appPosters.length;
                        const activePoster = appPosters[slideIdx];
                        const slideTheme = PREMIUM_POSTER_THEMES[slideIdx % PREMIUM_POSTER_THEMES.length];
                        const ctaText = getPosterCtaLabel(activePoster);
                        const fallbackUrl = PREMIUM_POSTER_FALLBACK_IMAGES[slideIdx % PREMIUM_POSTER_FALLBACK_IMAGES.length];
                        const primaryAvailable = Boolean(activePoster.imageUrl) && !failedImages[activePoster.id];
                        const resolvedImgUrl = primaryAvailable ? activePoster.imageUrl : fallbackUrl;
                        const showImage = primaryAvailable || !failedFallbackImages[activePoster.id];

                        return (
                          <div
                            onClick={() => handlePosterClick(activePoster)}
                            className={`w-full h-full relative p-6 sm:p-8 lg:p-12 text-white flex flex-col justify-between cursor-pointer group/banner bg-gradient-to-br ${slideTheme.baseBg}`}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handlePosterClick(activePoster);
                              }
                            }}
                          >
                            {/* Vivid Full-Bleed Curated Photograph with Subtle Ken Burns Zoom */}
                            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                              {showImage && (
                                <motion.img
                                  key={`img-${activePoster.id}-${resolvedImgUrl}`}
                                  src={resolvedImgUrl}
                                  alt={activePoster.title}
                                  loading="eager"
                                  decoding="async"
                                  referrerPolicy="no-referrer"
                                  initial={{ scale: 1.05 }}
                                  animate={{ scale: 1.0 }}
                                  transition={{ duration: 5, ease: 'easeOut' }}
                                  onError={() => {
                                    if (primaryAvailable) {
                                      setFailedImages(prev => ({ ...prev, [activePoster.id]: true }));
                                    } else {
                                      setFailedFallbackImages(prev => ({ ...prev, [activePoster.id]: true }));
                                    }
                                  }}
                                  className="w-full h-full object-cover object-center group-hover/banner:scale-105 transition-transform duration-700 ease-out"
                                />
                              )}
                              {/* Measured Scrim for exceptional high-contrast legibility */}
                              <div className={`absolute inset-0 ${slideTheme.scrimClass}`} />
                            </div>

                            {/* Top Content Row: Tag / Badge */}
                            <div className="relative z-10 flex items-center justify-between gap-3">
                              <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r ${slideTheme.badge} shadow-md`}>
                                <Sparkles className="w-4 h-4" />
                                <span>{activePoster.badge || '2026 Batch Specialized'}</span>
                              </span>

                              <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-bold shadow-xs">
                                <Award className="w-3.5 h-3.5 text-amber-300" />
                                <span>{activeApp.name}</span>
                              </span>
                            </div>

                            {/* Middle/Bottom Content: Large Title & Description */}
                            <div className="relative z-10 space-y-2 lg:space-y-3 max-w-2xl">
                              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight drop-shadow-md">
                                {activePoster.title}
                              </h2>
                              {activePoster.subtitle && (
                                <p className="text-xs sm:text-sm lg:text-base text-white/95 leading-relaxed font-medium line-clamp-2 drop-shadow-xs max-w-xl">
                                  {activePoster.subtitle}
                                </p>
                              )}
                            </div>

                            {/* Bottom Controls Row: Slide Indicator Dots & CTA Button */}
                            <div className="relative z-10 flex items-center justify-between gap-4 pt-2">
                              {/* Slide Indicator Pills */}
                              <div className="flex items-center gap-2">
                                {appPosters.map((_, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (appPosters.length <= 1) return;
                                      setPosterSlide(([prev]) => {
                                        const cur = ((prev % appPosters.length) + appPosters.length) % appPosters.length;
                                        if (idx === cur) return [prev, 1];
                                        return [prev + (idx - cur), idx > cur ? 1 : -1];
                                      });
                                    }}
                                    className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                                      slideIdx === idx
                                        ? 'w-9 bg-amber-300 shadow-md shadow-amber-300/60'
                                        : 'w-2.5 bg-white/50 hover:bg-white/80'
                                    }`}
                                    aria-label={`Go to slide ${idx + 1}`}
                                  />
                                ))}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handlePosterClick(activePoster);
                                }}
                                className="px-6 py-3 bg-white hover:bg-amber-300 text-slate-950 font-black rounded-2xl text-xs sm:text-sm transition-all duration-200 shadow-lg shadow-black/25 hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer group-hover/banner:bg-amber-300"
                              >
                                <span>{ctaText}</span>
                                <ArrowRight className="h-4 w-4 transition-transform group-hover/banner:translate-x-1" />
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </motion.div>
                  </AnimatePresence>

                  {/* Luminous Auto-Slide Progress Bar */}
                  {appPosters.length > 1 && !isCarouselHovered && (
                    <motion.div
                      key={`progress-${posterStep}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 5, ease: 'linear' }}
                      style={{ transformOrigin: '0% 50%' }}
                      className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-amber-300 via-yellow-200 to-white z-20 pointer-events-none opacity-90"
                    />
                  )}
                </div>
              );
            })()}

            {/* Left & Right Navigation Arrows */}
            {appPosters.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToPrevPoster();
                  }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/25 hover:bg-white/40 text-white backdrop-blur-md border border-white/40 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer z-20 hover:scale-110 active:scale-95"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goToNextPoster();
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-white/25 hover:bg-white/40 text-white backdrop-blur-md border border-white/40 flex items-center justify-center shadow-lg opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer z-20 hover:scale-110 active:scale-95"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
        ) : null}
      </div>

      {/* 2. DIRECT HOME SCREEN: ONE-TAP PRELIMS / MAINS SWITCHER & SUBJECTS GRID */}
      <div ref={subjectsSectionRef} className="pt-2 space-y-6 scroll-mt-6">
        {/* Section Header + One-Tap PRELIMS / MAINS Toggle Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-white border border-indigo-100 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-purple-100 to-indigo-100 border border-purple-200 text-purple-700 flex items-center justify-center font-bold shrink-0 shadow-2xs">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 leading-tight">
                {subjectFilter === 'prelims' ? `${examPrefix} Prelims Subjects` : `${examPrefix} Mains Subjects`}
              </h3>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                {filteredSubjects.length} {filteredSubjects.length === 1 ? 'Subject' : 'Subjects'} with full unit hierarchy, concept notes & MCQ sets
              </p>
            </div>
          </div>

          {/* One-Tap PRELIMS / MAINS Switcher */}
          <div
            role="tablist"
            aria-label="Exam Stage Switcher"
            className="grid grid-cols-2 p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200 shadow-inner w-full sm:w-auto sm:min-w-[340px] gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subjectFilter === 'prelims'}
              onClick={() => setSubjectFilter('prelims')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                subjectFilter === 'prelims'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-md'
                  : 'text-slate-700 hover:bg-white/80'
              }`}
            >
              <span>🎯</span>
              <span>PRELIMS</span>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                subjectFilter === 'prelims' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {prelimsSubjects.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subjectFilter === 'mains'}
              onClick={() => setSubjectFilter('mains')}
              className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                subjectFilter === 'mains'
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md'
                  : 'text-slate-700 hover:bg-white/80'
              }`}
            >
              <span>📖</span>
              <span>MAINS</span>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                subjectFilter === 'mains' ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {mainsSubjects.length}
              </span>
            </button>
          </div>
        </div>

        {/* 3. MULTI-COLUMN SUBJECT CARDS (BIGGER, WIDER, PREMIUM WITH EXACT MOBILE VISUALS) */}
        {syllabusList.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center space-y-4 border border-dashed border-slate-300 shadow-xs">
            <div className="h-16 w-16 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto text-3xl font-black">
              📚
            </div>
            <h4 className="text-lg font-black text-slate-900">Syllabus Not Configured Yet</h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              No syllabus structure is present for {activeApp?.name}. Configure subjects and topics in the Admin Panel.
            </p>
          </div>
        ) : filteredSubjects.length > 0 ? (
          <motion.div
            key={subjectFilter}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
          >
            {filteredSubjects.map((subj, idx) => {
              const subjectImg = getCuratedSubjectImage(subj, idx);
              const cardTheme = getBrightCardTheme(`${subj.id || ''} ${subj.name || ''}`, idx);
              const units = subj.units || [];
              const totalTopics = units.reduce((acc, u) => acc + (u?.topics?.length || 0), 0);
              const count = subjectQuestionsCountMap[subj.id] || 0;
              const totalMcqsDisplay = count > 0 ? `${count.toLocaleString()} MCQs` : '0 MCQs';
              const subjStats = subjectStatsMap[subj.id] || { mcqsCount: 0, setsCount: 0, completionPct: 0 };

              return (
                <motion.div
                  key={subj.id}
                  whileHover={{ y: -4, scale: 1.006 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => handleStartCard(subj.id)}
                  className={`${cardTheme.cardBgClass} rounded-3xl overflow-hidden border-2 ${cardTheme.borderClass} shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col group relative p-3 sm:p-4`}
                >
                  {/* Prominent Bright Daylight Subject Image (Bigger & Wider for Desktop: h-72 sm:h-80 lg:h-88) */}
                  <div className="relative h-64 sm:h-72 md:h-80 lg:h-88 w-full overflow-hidden rounded-2xl bg-sky-100 z-10 shrink-0">
                    <SmartCardImage
                      src={subjectImg}
                      alt={subj.name}
                      fallbackLabel={subj.name}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                    />

                    {/* Top Bar: PRELIMS/MAINS Badge & Total MCQ Badge */}
                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
                      <span className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider shadow-md border ${cardTheme.badgeBgClass} flex items-center gap-1.5 backdrop-blur-md`}>
                        <span>🎯</span>
                        <span>{subj.category === 'mains' ? 'MAINS' : subj.category === 'both' ? 'DUAL' : 'PRELIMS'}</span>
                      </span>

                      <span className="px-3.5 py-1.5 rounded-full text-xs font-black shadow-md bg-white/95 text-[#1E1B4B] border border-slate-200 flex items-center gap-1.5 tracking-tight shrink-0 backdrop-blur-md">
                        <span className="text-xs">📝</span>
                        <span className="font-extrabold">{totalMcqsDisplay}</span>
                      </span>
                    </div>
                  </div>

                  {/* Compact Single-Row Bottom Bar matching Mobile Card Design */}
                  <div className={`px-3 py-3 min-h-[72px] relative z-10 flex flex-row items-center justify-between gap-3 ${cardTheme.bodyBgClass} rounded-b-2xl shrink-0 mt-2`}>
                    <div className="min-w-0 flex-1">
                      <div className={`h-1.5 w-12 rounded-full bg-gradient-to-r ${cardTheme.accentBarClass} mb-1.5`} />
                      <h4 className="text-sm sm:text-base font-black text-[#1E1B4B] leading-tight line-clamp-2">
                        {subj.name}
                      </h4>
                    </div>

                    <ReferenceStatStrip
                      themeId={cardTheme.id}
                      percentage={subjStats.completionPct}
                      tiles={[
                        { type: 'units', count: units.length, label: 'Units' },
                        { type: 'topics', count: totalTopics, label: 'Topics' },
                        { type: 'sets', count: subjStats.setsCount, label: 'Sets' },
                        { type: 'mcqs', count: subjStats.mcqsCount, label: "MCQ's" },
                      ]}
                    />
                  </div>

                  {/* Desktop Quick Action Buttons */}
                  <div className="pt-3 flex items-center gap-2.5 z-10">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const firstUnit = subj.units?.[0];
                        const firstTopic = firstUnit?.topics?.[0];
                        const firstSubtopic = firstTopic?.subtopics?.[0] || 'General';
                        if (firstUnit && firstTopic) {
                          onSelectSubtopic(subj.id, firstUnit.id, firstTopic.id, firstSubtopic);
                        } else {
                          handleStartCard(subj.id);
                        }
                      }}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.02] active:scale-95"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>Start Practice</span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onSelectSubject) {
                          onSelectSubject(subj.id);
                        }
                      }}
                      className="py-2.5 px-4 rounded-xl bg-white/90 hover:bg-white text-slate-800 border border-slate-300 font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer hover:border-slate-400"
                    >
                      <span>Explore Units ({units.length})</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <div className="bg-white rounded-3xl p-12 text-center space-y-4 border border-dashed border-slate-300 shadow-xs">
            <h4 className="text-base font-black text-slate-800">
              No subjects available in {subjectFilter.toUpperCase()}
            </h4>
            <button
              type="button"
              onClick={() => setSubjectFilter(subjectFilter === 'prelims' ? 'mains' : 'prelims')}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer"
            >
              Switch to {subjectFilter === 'prelims' ? 'MAINS' : 'PRELIMS'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
