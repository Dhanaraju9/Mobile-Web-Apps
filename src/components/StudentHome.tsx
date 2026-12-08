import React, { useState } from 'react';
import { AppConfig, Question, Poster, CurrentAffairsItem, SubscriptionPackage, NotificationItem } from '../types';
import { BookOpen, Award, CheckCircle, ChevronRight, ChevronLeft, ArrowRight, ArrowLeft, ExternalLink, Play, Bookmark, Calendar, FileText, Sparkles, Star, Shield, Bell, X, Flame, Globe, Compass, Landmark, Newspaper } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { defaultCuratedPosters } from '../lib/defaultData';
import {
  getCuratedSubjectImage,
  getBrightCardTheme,
  SmartCardImage,
  ReferenceStatStrip,
  computeSetsFromQuestions,
  computeTopicCompletionPercentage,
} from '../lib/subjectVisuals';

interface StudentHomeProps {
  activeApp: AppConfig;
  apps?: AppConfig[];
  questions: Question[];
  posters: Poster[];
  currentAffairs: CurrentAffairsItem[];
  subscriptions: SubscriptionPackage[];
  notifications?: NotificationItem[];
  onSelectApp?: (appId: string) => void;
  onSelectSubtopic: (subjectId: string, unitId: string, topicId: string, subtopic: string) => void;
  onSelectSubject?: (subjectId: string) => void;
  onOpenCheckout: (pack: SubscriptionPackage) => void;
  onOpenSubscriptionPlans?: () => void;
  onNavigateToCurrentAffairs: () => void;
  onNavigateToMockTests?: () => void;
  onNavigateToBookmarks?: () => void;
  onOpenGenerator?: () => void;
  selectedLanguage: string;
  isDesktopMode?: boolean;
}

export default function StudentHome({
  activeApp,
  apps = [],
  questions = [],
  posters = [],
  currentAffairs = [],
  subscriptions = [],
  notifications = [],
  onSelectApp,
  onSelectSubtopic,
  onSelectSubject,
  onOpenCheckout,
  onOpenSubscriptionPlans,
  onNavigateToCurrentAffairs,
  onNavigateToMockTests,
  onNavigateToBookmarks,
  onOpenGenerator,
  selectedLanguage,
  isDesktopMode = false,
}: StudentHomeProps) {
  const examPrefix = (activeApp?.name || 'Exam').split(' ')[0] || 'Exam';
  const syllabusList = activeApp?.syllabus || [];

  // Curated vibrant high-resolution fallback photography so every slide has a distinct premium image
  const PREMIUM_POSTER_FALLBACK_IMAGES = React.useMemo(
    () => [
      'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1400&q=85',
      'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=1400&q=85',
    ],
    []
  );

  // Distinct vibrant daylight editorial color-grading palettes per slide (bright, luminous, zero dark backgrounds)
  const PREMIUM_POSTER_THEMES = React.useMemo(
    () => [
      {
        baseBg: 'from-[#2563EB] via-[#3B82F6] to-[#06B6D4]',
        scrimClass: 'bg-gradient-to-t from-[#1D4ED8]/82 via-[#2563EB]/48 to-transparent sm:bg-gradient-to-r sm:from-[#1D4ED8]/82 sm:via-[#2563EB]/48 sm:to-[#06B6D4]/12',
        badge: 'from-amber-200 via-amber-300 to-yellow-300 text-slate-950',
        glow: 'bg-amber-300/30',
      },
      {
        baseBg: 'from-[#059669] via-[#10B981] to-[#0EA5E9]',
        scrimClass: 'bg-gradient-to-t from-[#047857]/82 via-[#059669]/48 to-transparent sm:bg-gradient-to-r sm:from-[#047857]/82 sm:via-[#0D9488]/48 sm:to-[#0EA5E9]/12',
        badge: 'from-emerald-100 via-amber-200 to-yellow-200 text-emerald-950',
        glow: 'bg-emerald-200/30',
      },
      {
        baseBg: 'from-[#4F46E5] via-[#6366F1] to-[#38BDF8]',
        scrimClass: 'bg-gradient-to-t from-[#4338CA]/82 via-[#4F46E5]/48 to-transparent sm:bg-gradient-to-r sm:from-[#4338CA]/82 sm:via-[#4F46E5]/48 sm:to-[#38BDF8]/12',
        badge: 'from-sky-200 via-cyan-200 to-amber-200 text-slate-950',
        glow: 'bg-sky-300/30',
      },
      {
        baseBg: 'from-[#E11D48] via-[#F43F5E] to-[#F59E0B]',
        scrimClass: 'bg-gradient-to-t from-[#BE123C]/82 via-[#E11D48]/48 to-transparent sm:bg-gradient-to-r sm:from-[#BE123C]/82 sm:via-[#E11D48]/48 sm:to-[#F59E0B]/12',
        badge: 'from-amber-100 via-amber-200 to-orange-200 text-rose-950',
        glow: 'bg-orange-300/30',
      },
      {
        baseBg: 'from-[#7C3AED] via-[#8B5CF6] to-[#F59E0B]',
        scrimClass: 'bg-gradient-to-t from-[#6D28D9]/82 via-[#7C3AED]/48 to-transparent sm:bg-gradient-to-r sm:from-[#6D28D9]/82 sm:via-[#7C3AED]/48 sm:to-[#F59E0B]/14',
        badge: 'from-yellow-100 via-amber-200 to-amber-300 text-purple-950',
        glow: 'bg-fuchsia-300/30',
      },
      {
        baseBg: 'from-[#0284C7] via-[#0EA5E9] to-[#EAB308]',
        scrimClass: 'bg-gradient-to-t from-[#0369A1]/82 via-[#0284C7]/48 to-transparent sm:bg-gradient-to-r sm:from-[#0369A1]/82 sm:via-[#0284C7]/48 sm:to-[#EAB308]/12',
        badge: 'from-amber-200 via-yellow-200 to-amber-300 text-slate-950',
        glow: 'bg-cyan-200/30',
      },
    ],
    []
  );

  // Track images that failed to load over network or CORS (and fallback failures)
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [failedFallbackImages, setFailedFallbackImages] = useState<Record<string, boolean>>({});

  // Robust poster list resolution with graceful default curated fallback
  const appPosters = React.useMemo(() => {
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

    // If custom posters exist and match, return them
    if (liveCustomPosters.length > 0) {
      return liveCustomPosters;
    }

    // Graceful fallback to rich curated posters for this app
    const fallbackList = (defaultCuratedPosters || []).filter(p => {
      const pAppIds = p.appIds || [];
      return pAppIds.includes('all') || pAppIds.includes(activeAppId);
    });

    return fallbackList.length > 0 ? fallbackList : defaultCuratedPosters || [];
  }, [posters, activeApp?.id]);

  // Eagerly preload all poster & fallback images into browser cache so sliding NEVER flashes blank
  React.useEffect(() => {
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

  const [subjectFilter, setSubjectFilter] = useState<'prelims' | 'mains'>('prelims');
  const subjectsSectionRef = React.useRef<HTMLDivElement | null>(null);

  // Seamless directional poster slide state [monotoneStep, direction] — eliminates dark gap & rewind
  const [[posterStep, slideDirection], setPosterSlide] = useState<[number, number]>([0, 1]);
  const [isCarouselHovered, setIsCarouselHovered] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const activePosterIdx = appPosters.length > 0
    ? ((posterStep % appPosters.length) + appPosters.length) % appPosters.length
    : 0;

  const goToNextPoster = React.useCallback(() => {
    if (appPosters.length <= 1) return;
    setPosterSlide(([prev]) => [prev + 1, 1]);
  }, [appPosters.length]);

  const goToPrevPoster = React.useCallback(() => {
    if (appPosters.length <= 1) return;
    setPosterSlide(([prev]) => [prev - 1, -1]);
  }, [appPosters.length]);

  const goToPosterIndex = React.useCallback(
    (targetIdx: number) => {
      if (appPosters.length <= 1) return;
      setPosterSlide(([prev]) => {
        const currentIdx = ((prev % appPosters.length) + appPosters.length) % appPosters.length;
        if (targetIdx === currentIdx) return [prev, 1];
        const dir = targetIdx > currentIdx ? 1 : -1;
        return [prev + (targetIdx - currentIdx), dir];
      });
    },
    [appPosters.length]
  );

  // Touch gesture state for native mobile swipe
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchEndX, setTouchEndX] = useState<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsCarouselHovered(true);
    setTouchEndX(null);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    setIsCarouselHovered(false);
    if (touchStartX === null || touchEndX === null) return;
    const distance = touchStartX - touchEndX;
    const minSwipeDistance = 45;
    if (distance > minSwipeDistance && appPosters.length > 1) {
      goToNextPoster();
    } else if (distance < -minSwipeDistance && appPosters.length > 1) {
      goToPrevPoster();
    }
    setTouchStartX(null);
    setTouchEndX(null);
  };

  const adminNotifications = (notifications || []).filter(n => 
    n && 
    n.appIds?.includes(activeApp?.id)
  ).map(n => ({
    id: n.id,
    title: n.title,
    message: n.message,
    time: n.date,
    read: false,
    type: 'Admin Broadcast'
  }));

  const notificationsList = adminNotifications;
  const unreadCount = notificationsList.filter(n => !n.read).length;

  React.useEffect(() => {
    if (appPosters.length <= 1 || isCarouselHovered) return;
    const interval = setInterval(() => {
      setPosterSlide(([prev]) => [prev + 1, 1]);
    }, 5000);
    return () => clearInterval(interval);
  }, [appPosters.length, isCarouselHovered]);

  const prelimsSubjects = React.useMemo(
    () => syllabusList.filter(subj => subj && (subj.category === 'prelims' || subj.category === 'both' || !subj.category)),
    [syllabusList]
  );

  const mainsSubjects = React.useMemo(
    () => syllabusList.filter(subj => subj && (subj.category === 'mains' || subj.category === 'both')),
    [syllabusList]
  );

  // If switched to an app that only has Mains subjects, auto-select Mains
  React.useEffect(() => {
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

  // Helper to get bright daylight, domain-specific subject images
  const getSubjectImage = (subj: any, index: number = 0) => {
    return getCuratedSubjectImage(subj, index);
  };

  const getSubjectColor = (subj: any) => {
    if (subj?.color) return subj.color;
    
    const n = (subj?.name || '').toLowerCase();
    if (n.includes('geography')) return 'from-teal-600 to-emerald-700';
    if (n.includes('history') && !n.includes('andhra')) return 'from-amber-600 to-orange-700';
    if (n.includes('society')) return 'from-orange-500 to-amber-600';
    if (n.includes('mental') || n.includes('ability')) return 'from-indigo-600 to-blue-700';
    if (n.includes('andhra') || n.includes('cultural')) return 'from-amber-600 to-orange-700';
    if (n.includes('constitution')) return 'from-blue-700 to-indigo-800';
    if (n.includes('economy')) return 'from-emerald-600 to-teal-800';
    if (n.includes('science') || n.includes('tech')) return 'from-cyan-600 to-blue-800';
    return 'from-orange-500 to-orange-700';
  };

  // Fast precomputed MCQ counts per subject (O(N) once instead of O(N * S) on every render)
  const subjectQuestionsCountMap = React.useMemo(() => {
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

  // Precomputed questions list per subject and topic for accurate Sets & Completion % calculation
  const subjectStatsMap = React.useMemo(() => {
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

  // Helper to dynamically calculate total MCQs for each subject
  const getSubjectQuestionsCount = (subj: any) => {
    if (!subj) return 0;
    return subjectQuestionsCountMap[subj.id] || 0;
  };

  const getSubjectMcqsDisplay = (subj: any, _totalTopics: number) => {
    const realCount = getSubjectQuestionsCount(subj);
    if (realCount > 0) {
      return `${realCount.toLocaleString()} MCQs`;
    }
    return `0 MCQs`;
  };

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

    // 1. Explicit targetType routing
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
      } else if (subscriptions && subscriptions.length > 0) {
        onOpenCheckout(subscriptions[0]);
      }
      return;
    }

    if (poster.targetType === 'subject' && poster.targetSubjectId) {
      if (onSelectSubject) {
        onSelectSubject(poster.targetSubjectId);
      } else {
        handleStartCard(poster.targetSubjectId);
      }
      return;
    }

    if (poster.targetType === 'url' || (poster.actionUrl && (poster.actionUrl.startsWith('http://') || poster.actionUrl.startsWith('https://')))) {
      if (poster.actionUrl) {
        try {
          const a = document.createElement('a');
          a.href = poster.actionUrl;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch {
          // graceful fallback
        }
        return;
      }
    }

    // 2. Hash / Route keyword in actionUrl
    if (poster.actionUrl) {
      const url = poster.actionUrl.toLowerCase();
      if (url.includes('mock') || url.includes('test') || url.includes('quiz')) {
        if (onNavigateToMockTests) {
          onNavigateToMockTests();
          return;
        }
        if (onOpenGenerator) {
          onOpenGenerator();
          return;
        }
      }
      if (url.includes('bookmark')) {
        if (onNavigateToBookmarks) {
          onNavigateToBookmarks();
          return;
        }
      }
      if (url.includes('current-affairs') || url.includes('affairs') || url.includes('news')) {
        onNavigateToCurrentAffairs();
        return;
      }
      if (url.includes('subscri') || url.includes('plan') || url.includes('offer') || url.includes('pro') || url.includes('checkout')) {
        if (onOpenSubscriptionPlans) onOpenSubscriptionPlans();
        else if (subscriptions.length > 0) onOpenCheckout(subscriptions[0]);
        return;
      }
      if (url.includes('prelim')) {
        setSubjectFilter('prelims');
        return;
      }
      if (url.includes('main')) {
        setSubjectFilter('mains');
        return;
      }
      const matched = syllabusList.find(s => s.id === poster.actionUrl || url.includes(s.id.toLowerCase()));
      if (matched) {
        if (onSelectSubject) onSelectSubject(matched.id);
        else handleStartCard(matched.id);
        return;
      }
    }

    // 3. Intelligent Content Fallback from title, subtitle & badge
    const text = `${poster.title || ''} ${poster.subtitle || ''} ${poster.badge || ''}`.toLowerCase();

    if (text.includes('mock') || text.includes('simulator') || text.includes('grand test') || text.includes('full length')) {
      if (onNavigateToMockTests) {
        onNavigateToMockTests();
        return;
      }
      if (onOpenGenerator) {
        onOpenGenerator();
        return;
      }
    }

    if (text.includes('current affairs') || text.includes('daily quiz') || text.includes('compendium') || text.includes('వర్తమాన')) {
      onNavigateToCurrentAffairs();
      return;
    }

    if (text.includes('subscription') || text.includes('plan') || text.includes('offer') || text.includes('50%') || text.includes('scholarship') || text.includes('pricing') || text.includes('pro')) {
      if (onOpenSubscriptionPlans) {
        onOpenSubscriptionPlans();
      } else if (subscriptions.length > 0) {
        onOpenCheckout(subscriptions[0]);
      }
      return;
    }

    // Subject name matching
    for (const subj of syllabusList) {
      const sName = (subj.name || '').toLowerCase();
      const keywords = sName.split(/[\s,&-]+/).filter(w => w.length >= 3);
      if (text.includes(sName) || keywords.some(k => text.includes(k))) {
        if (onSelectSubject) onSelectSubject(subj.id);
        else handleStartCard(subj.id);
        return;
      }
    }

    // Prelims vs Mains detection
    if (text.includes('prelim') || text.includes('screening') || text.includes('test series') || text.includes('pyqs')) {
      focusSubjectsStage('prelims');
      return;
    }

    if (text.includes('main') || text.includes('strategy') || text.includes('mentorship') || text.includes('guidance')) {
      focusSubjectsStage('mains');
      return;
    }

    // Default fallback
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
    if (poster.targetType === 'subject') return 'Practice Subject';
    if (poster.targetType === 'url' || (poster.actionUrl && poster.actionUrl.startsWith('http'))) return 'Open Link';

    const text = `${poster.title || ''} ${poster.subtitle || ''} ${poster.badge || ''}`.toLowerCase();
    if (text.includes('mock') || text.includes('simulator') || text.includes('test series')) return 'Attempt Mock Test';
    if (text.includes('current affairs') || text.includes('daily quiz')) return 'Open Current Affairs';
    if (text.includes('subscription') || text.includes('offer') || text.includes('50%') || text.includes('scholarship')) return 'View Plans & Offers';
    if (text.includes('prelim')) return 'Explore Prelims';
    if (text.includes('main')) return 'Explore Mains';
    if (text.includes('polity') || text.includes('constitution') || text.includes('history') || text.includes('economy') || text.includes('geography') || text.includes('science') || text.includes('reasoning')) return 'Start Practice';
    return 'Explore Now';
  };

  return (
    <div className="w-full max-w-full space-y-6 pb-6 md:pb-8 font-sans">
      
      {/* HEADER BAR (Always Visible on Home Screen) */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h1 className="text-xl font-black text-slate-900 leading-tight">Welcome back!</h1>
          <p className="text-[11px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Your Success Partner for {activeApp.name}</p>
        </div>
        <button
          onClick={() => setIsNotificationsOpen(true)}
          className="relative h-11 w-11 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 transition-all cursor-pointer group"
        >
          <Bell className="h-5 w-5 group-hover:scale-110 transition-transform" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow-md border-2 border-white animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

          {/* Posters & Promotional Banner Section (Zero-Gap Seamless Premium Carousel) */}
          <div className="space-y-3 my-3 sm:my-4">
            {appPosters.length > 0 ? (
              <div
                onMouseEnter={() => setIsCarouselHovered(true)}
                onMouseLeave={() => setIsCarouselHovered(false)}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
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
                className="relative group w-full focus:outline-none focus:ring-2 focus:ring-amber-500/50 rounded-3xl"
                aria-label="Promotional Carousel"
              >
                {/* Hidden decoded image preloader so incoming slides are 100% painted on frame 0 */}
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
                      className={`relative h-[184px] sm:h-[224px] md:h-[264px] lg:h-[284px] ${isDesktopMode ? 'xl:h-[310px]' : ''} w-full overflow-hidden rounded-2xl sm:rounded-3xl shadow-xl shadow-indigo-950/15 border border-white/25 ring-1 ring-slate-200/80 bg-gradient-to-r ${activeTheme.baseBg} select-none`}
                    >
                      {/* Simultaneous edge-to-edge push transition (NO mode="wait", opacity stays 1 — ZERO blank dark gap!) */}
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
                            x: { duration: 0.56, ease: [0.22, 1, 0.36, 1] },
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
                                className={`w-full h-full relative p-4 sm:p-6 md:p-8 text-white flex flex-col justify-between cursor-pointer touch-manipulation group/banner bg-gradient-to-br ${slideTheme.baseBg}`}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handlePosterClick(activePoster);
                                  }
                                }}
                              >
                                {/* Vivid Full-Bleed Curated / Admin Poster Photograph with Subtle Ken Burns Zoom */}
                                <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                                  {showImage ? (
                                    <motion.img
                                      key={`img-${activePoster.id}-${resolvedImgUrl}`}
                                      src={resolvedImgUrl}
                                      alt={activePoster.title}
                                      loading="eager"
                                      decoding="async"
                                      referrerPolicy="no-referrer"
                                      initial={{ scale: 1.07 }}
                                      animate={{ scale: 1.0 }}
                                      transition={{ duration: 5.2, ease: 'easeOut' }}
                                      onError={() => {
                                        if (primaryAvailable) {
                                          setFailedImages(prev => ({ ...prev, [activePoster.id]: true }));
                                        } else {
                                          setFailedFallbackImages(prev => ({ ...prev, [activePoster.id]: true }));
                                        }
                                      }}
                                      className="w-full h-full object-cover object-center group-hover/banner:scale-105 transition-transform duration-700 ease-out"
                                    />
                                  ) : (
                                    <>
                                      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fde68a_1.2px,transparent_1.2px)] [background-size:18px_18px]" />
                                      <div className={`absolute -top-20 -right-16 w-72 h-72 rounded-full ${slideTheme.glow} blur-3xl`} />
                                      <div className="absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
                                    </>
                                  )}

                                  {/* Asymmetric Luminous Editorial Scrim: protects left typography while keeping right imagery vivid & bright */}
                                  <div className={`absolute inset-0 ${slideTheme.scrimClass}`} />
                                  {/* Subtle Top & Bottom Luxury Rim Glow */}
                                  <div className="absolute inset-0 ring-1 ring-inset ring-white/20 rounded-2xl sm:rounded-3xl" />
                                </div>

                                {/* Top Row: Premium Badge & Slide Counter */}
                                <div className="relative z-10 flex items-start justify-between gap-2">
                                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r ${slideTheme.badge} text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-lg shadow-black/15`}>
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>{activePoster.badge || 'Featured'}</span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[10px] sm:text-xs font-black text-white border border-white/25 shadow-sm tabular-nums">
                                      {slideIdx + 1} / {appPosters.length}
                                    </span>
                                  </div>
                                </div>

                                {/* Middle Row: Editorial Headline & Subtitle */}
                                <div className="relative z-10 space-y-1.5 sm:space-y-2 max-w-2xl my-auto pr-4 sm:pr-12">
                                  <h4 className="text-lg sm:text-2xl md:text-3xl font-black text-white leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] tracking-tight">
                                    {activePoster.title}
                                  </h4>
                                  {activePoster.subtitle && (
                                    <p className="text-xs sm:text-sm text-white/95 font-medium leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.4)] line-clamp-2 max-w-xl">
                                      {activePoster.subtitle}
                                    </p>
                                  )}
                                </div>

                                {/* Bottom Row: Slide Dots & Elevated CTA */}
                                <div className="relative z-10 flex items-center justify-between gap-3 pt-2">
                                  <div className="flex items-center gap-1.5 sm:gap-2">
                                    {appPosters.map((_, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          goToPosterIndex(idx);
                                        }}
                                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                                          slideIdx === idx
                                            ? 'w-7 sm:w-8 bg-amber-300 shadow-md shadow-amber-300/60'
                                            : 'w-2 bg-white/45 hover:bg-white/80'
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
                                    className="px-4 sm:px-6 py-2 sm:py-2.5 bg-white hover:bg-amber-300 text-slate-950 font-black rounded-xl sm:rounded-2xl text-xs sm:text-sm transition-all duration-200 shadow-lg shadow-black/25 hover:scale-105 active:scale-95 flex items-center gap-2 cursor-pointer group-hover/banner:bg-amber-300"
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

                      {/* Subtle Luminous Auto-Slide Progress Bar along top edge */}
                      {appPosters.length > 1 && !isCarouselHovered && (
                        <motion.div
                          key={`progress-${posterStep}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ duration: 5, ease: 'linear' }}
                          style={{ transformOrigin: '0% 50%' }}
                          className="absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-amber-300 via-yellow-200 to-white/90 z-20 pointer-events-none opacity-85"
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
                      className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 h-9 w-9 sm:h-11 sm:w-11 rounded-full bg-white/20 hover:bg-white/35 text-white backdrop-blur-md border border-white/30 flex items-center justify-center shadow-lg opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer z-20 hover:scale-110 active:scale-95"
                      aria-label="Previous Slide"
                    >
                      <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        goToNextPoster();
                      }}
                      className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 h-9 w-9 sm:h-11 sm:w-11 rounded-full bg-white/20 hover:bg-white/35 text-white backdrop-blur-md border border-white/30 flex items-center justify-center shadow-lg opacity-80 sm:opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer z-20 hover:scale-110 active:scale-95"
                      aria-label="Next Slide"
                    >
                      <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
                    </button>
                  </>
                )}
              </div>
            ) : (
              /* Fallback Hero Banner when no posters configured */
              <div 
                onClick={() => setSubjectFilter('prelims')}
                className="relative h-[180px] sm:h-[220px] md:h-[260px] w-full overflow-hidden rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-950/20 border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-indigo-950 via-slate-900 to-amber-950 p-4 sm:p-6 md:p-8 text-white flex flex-col justify-between cursor-pointer group"
                role="button"
                tabIndex={0}
              >
                <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:16px_16px]" />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-slate-950 text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-lg">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>2026 Batch</span>
                  </span>
                  <span className="text-[10px] sm:text-xs font-bold text-amber-300 bg-amber-950/60 px-2.5 py-1 rounded-full border border-amber-500/30">
                    High-Yield Preparation
                  </span>
                </div>
                <div className="relative z-10 space-y-1 max-w-xl">
                  <h4 className="text-lg sm:text-2xl md:text-3xl font-black text-white leading-tight drop-shadow-md">
                    {activeApp?.name || 'Competitive Exams'} Master Hub
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-200 font-medium line-clamp-2">
                    Access complete Prelims & Mains Syllabus, 5,000+ Topic MCQs, and Daily Curated Current Affairs.
                  </p>
                </div>
                <div className="relative z-10 flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                    <span>⚡ Quick Launch</span>
                  </div>
                  <button
                    type="button"
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl sm:rounded-2xl text-xs sm:text-sm transition-all shadow-xl flex items-center gap-2 cursor-pointer group-hover:scale-105"
                  >
                    <span>Start Practice</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* DIRECT HOME SCREEN: SUNSET ORANGE SUBJECTS DASHBOARD & PRELIMS / MAINS SWITCHER */}
          <div
            ref={subjectsSectionRef}
            className="rounded-3xl bg-gradient-to-br from-[#FFB07A]/35 via-[#FFD2A3]/45 to-[#FFE5B8]/55 border-2 border-orange-300/90 p-3.5 sm:p-5 lg:p-6 space-y-4 shadow-md scroll-mt-4"
          >
            {/* Section Header + One-Tap PRELIMS / MAINS Toggle Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#F59E0B] p-3.5 sm:p-4 text-white shadow-sm">
              <div className="flex items-center gap-3 ">
                <div className="h-10 w-10 rounded-xl bg-white/20 border border-white/30 text-white flex items-center justify-center font-bold shrink-0">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[13.5px] sm:text-[13.5px] font-black text-white leading-tight">
                    {subjectFilter === 'prelims' ? `${examPrefix} Prelims Subjects Dashboard` : `${examPrefix} Mains Subjects Dashboard`}
                  </h3>
                  <p className="text-[9.5px] sm:text-[9.5px] text-amber-100 font-semibold leading-snug mt-0.5">
                    {filteredSubjects.length} {filteredSubjects.length === 1 ? 'Subject' : 'Subjects'} ready for practice
                  </p>
                </div>
              </div>

              {/* One-Tap PRELIMS / MAINS Switcher directly above Subjects */}
              <div
                role="tablist"
                aria-label="Exam Stage Switcher"
                className="grid grid-cols-2 p-1 bg-white/95 rounded-2xl border border-orange-200 shadow-sm w-full sm:w-auto sm:min-w-[290px] gap-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={subjectFilter === 'prelims'}
                  onClick={() => setSubjectFilter('prelims')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                    subjectFilter === 'prelims'
                      ? 'bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white shadow-md'
                      : 'text-orange-950 hover:bg-orange-50'
                  }`}
                >
                  <span>🎯</span>
                  <span>PRELIMS</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                    subjectFilter === 'prelims' ? 'bg-white/25 text-white' : 'bg-orange-100 text-orange-900'
                  }`}>
                    {prelimsSubjects.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={subjectFilter === 'mains'}
                  onClick={() => setSubjectFilter('mains')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                    subjectFilter === 'mains'
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md'
                      : 'text-indigo-950 hover:bg-indigo-50'
                  }`}
                >
                  <span>📖</span>
                  <span>MAINS</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                    subjectFilter === 'mains' ? 'bg-white/25 text-white' : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {mainsSubjects.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Direct Subjects Grid on Home Screen */}
            {syllabusList.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 sm:p-10 border border-dashed border-slate-300 text-center space-y-4 shadow-sm">
                <div className="h-14 w-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto text-2xl font-black">
                  📚
                </div>
                <div className="space-y-1.5 max-w-lg mx-auto">
                  <h4 className="text-lg font-black text-slate-900">Syllabus Not Configured Yet</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    No syllabus structure is present for <span className="font-bold text-slate-800">{activeApp?.name || 'this exam'}</span>. You can manually design subjects, units, topics, and MCQs separately for this exam in the Admin Panel.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    onClick={onNavigateToCurrentAffairs}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    Explore Current Affairs
                  </button>
                  {onOpenSubscriptionPlans && (
                    <button
                      onClick={onOpenSubscriptionPlans}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition-all shadow-sm cursor-pointer"
                    >
                      View Subscription Plans
                    </button>
                  )}
                </div>
              </div>
            ) : filteredSubjects.length > 0 ? (
              <motion.div
                key={subjectFilter}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5' : 'grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5'}
              >
                {filteredSubjects.map((subj, idx) => {
                  const subjectImg = getSubjectImage(subj, idx);
                  const cardTheme = getBrightCardTheme(`${subj.id || ''} ${subj.name || ''}`, idx);
                  const units = subj.units || [];
                  const totalTopics = units.reduce((acc, u) => acc + (u?.topics?.length || 0), 0);
                  const totalMcqsDisplay = getSubjectMcqsDisplay(subj, totalTopics);
                  const subjStats = subjectStatsMap[subj.id] || { mcqsCount: 0, setsCount: 0, completionPct: 0 };

                  return (
                    <motion.div
                      key={subj.id}
                      whileHover={{ y: -3, scale: 1.005 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleStartCard(subj.id)}
                      className={`${cardTheme.cardBgClass} rounded-2xl sm:rounded-3xl overflow-hidden border-2 ${cardTheme.borderClass} shadow-md hover:shadow-lg transition-all cursor-pointer flex flex-col group relative p-1.5 sm:p-2`}
                    >
                      {/* Prominent Bright Daylight Subject Image */}
                      <div className="relative h-52 sm:h-60 md:h-64 w-full overflow-hidden rounded-xl sm:rounded-2xl bg-sky-100 z-10 shrink-0">
                        <SmartCardImage
                          src={subjectImg}
                          alt={subj.name}
                          fallbackLabel={subj.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />

                        {/* Top Bar: PRELIMS/MAINS Badge & Total MCQ Badge */}
                        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 z-10">
                          <span className={`px-3 py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider shadow-md border ${cardTheme.badgeBgClass} flex items-center gap-1.5`}>
                            <span>🎯</span>
                            <span>{subj.category === 'mains' ? 'MAINS' : subj.category === 'both' ? 'DUAL' : 'PRELIMS'}</span>
                          </span>

                          <span className="px-3 py-1 rounded-full text-[10px] sm:text-xs font-black shadow-md bg-white/95 text-[#1E1B4B] border flex items-center gap-1.5 tracking-tight shrink-0">
                            <span className="text-xs">📝</span>
                            <span className="font-extrabold">{totalMcqsDisplay}</span>
                          </span>
                        </div>
                      </div>

                      {/* Compact Single-Row Bottom Bar */}
                      <div className={`px-2 sm:px-3.5 py-2 min-h-[60px] sm:min-h-[68px] relative z-10 flex flex-row items-center justify-between gap-1.5 sm:gap-2.5 ${cardTheme.bodyBgClass} rounded-b-xl sm:rounded-b-2xl shrink-0`}>
                        <div className="min-w-0 flex-1">
                          <div className={`h-1 sm:h-1.5 w-8 sm:w-10 rounded-full bg-gradient-to-r ${cardTheme.accentBarClass} mb-1`} />
                          <h4 className="text-[11px] sm:text-[13px] font-black text-[#1E1B4B] leading-tight line-clamp-2">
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
                    </motion.div>
                  );
                })}
              </motion.div>
            ) : (
              <div className="bg-white rounded-2xl p-8 text-center space-y-3 border border-dashed border-slate-300 shadow-xs">
                <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto text-xl font-black">
                  📚
                </div>
                <h4 className="text-sm font-black text-slate-800">
                  No subjects available in {subjectFilter.toUpperCase()}
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto font-medium">
                  Switch to {subjectFilter === 'prelims' ? 'MAINS' : 'PRELIMS'} with one tap to view available subjects.
                </p>
                <button
                  type="button"
                  onClick={() => setSubjectFilter(subjectFilter === 'prelims' ? 'mains' : 'prelims')}
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-all cursor-pointer"
                >
                  Switch to {subjectFilter === 'prelims' ? 'MAINS' : 'PRELIMS'}
                </button>
              </div>
            )}
          </div>

          <div className={isDesktopMode ? 'grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5 items-stretch' : 'space-y-4'}>
          {/* Mock Test Series Gateway Card */}
          <div 
            onClick={() => onNavigateToMockTests?.()}
            className="relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-6 bg-gradient-to-br from-sky-600 via-indigo-600 to-violet-700 text-white shadow-md cursor-pointer border border-sky-400/50 hover:scale-[1.01] transition-all group flex flex-col justify-between"
          >
            <div className="absolute right-4 top-3 opacity-20 text-5xl sm:text-6xl group-hover:scale-110 transition-transform">🏆</div>
            <div className="relative z-10 space-y-2 max-w-xl">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-[#1E1B4B] text-[10px] font-black uppercase tracking-wider shadow-2xs">
                ⚡ Custom Mock Test Studio
              </span>
              <h3 className="text-lg sm:text-2xl font-black">{examPrefix} Custom Mock Tests</h3>
              <div className="h-1 w-16 bg-gradient-to-r from-amber-300 to-yellow-200 rounded-full shadow-xs"></div>
              <p className="text-xs sm:text-sm text-sky-50 leading-relaxed font-medium">
                Create custom full-length, subject-wise, or current affairs mock tests with real negative marking rules, timer, scoring, and solution reviews.
              </p>
            </div>
            <div className="relative z-10 mt-4 flex items-center justify-between pt-2.5 border-t border-white/25 flex-wrap gap-2">
              <span className="text-xs font-bold text-amber-200 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Full-Length, Subject &amp; Monthly CA Tests
              </span>
              <div className="flex items-center gap-2">
                {onOpenGenerator && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenGenerator(); }}
                    className="px-3.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-[#1E1B4B] font-black rounded-xl text-xs shadow-md transition-all active:scale-95"
                  >
                    Generate Test ⚡
                  </button>
                )}
                <span className="px-3.5 py-1.5 bg-white text-[#1E1B4B] font-black rounded-xl text-xs flex items-center gap-1 shadow-xs group-hover:bg-amber-100 transition-colors">
                  My Mock Tests <ChevronRight className="h-4 w-4" />
                </span>
              </div>
            </div>
          </div>

          {/* PREMIUM CURRENT AFFAIRS CARD BANNER */}
          <div 
            onClick={onNavigateToCurrentAffairs}
            className={`w-full relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 p-6 sm:p-8 text-white shadow-xl cursor-pointer border-2 border-emerald-400/60 hover:scale-[1.01] transition-all group flex flex-col justify-between ${isDesktopMode ? '' : 'mt-4 mb-4'}`}
          >
            <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-25 pointer-events-none">
              <img src="https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=800&q=80" alt="Current Affairs" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            </div>

            <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 my-auto">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/25 border border-white/40 text-amber-100 text-[10px] font-black uppercase tracking-wider">
                  <span>⚡</span> Premium Feature • Updated Daily
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-white group-hover:underline">
                  Current Affairs Center
                </h3>
                <div className="h-1.5 w-16 bg-gradient-to-r from-amber-200 to-yellow-300 rounded-full shadow-sm"></div>
                <p className="text-xs sm:text-sm text-emerald-50 max-w-xl font-medium leading-relaxed">
                  Explore Month-wise & Year-wise current affairs compendiums, {examPrefix} exam alerts, economic survey PDFs, and high-yield study briefs.
                </p>
              </div>

              <div className="shrink-0 flex items-center gap-2 bg-[#FFF8E7] text-[#1E1B4B] px-5 py-3 rounded-2xl font-black text-xs shadow-lg group-hover:bg-[#FFF1CC] transition-colors">
                <span>Explore Archive</span>
                <ChevronRight className="h-4 w-4" />
              </div>
            </div>
          </div>
          </div>

      {/* Notifications Modal */}
      {isNotificationsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[95vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black">Push Notifications & Announcements</h3>
                  <p className="text-[11px] text-slate-400">{activeApp.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsNotificationsOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 p-6 overflow-y-auto space-y-3 bg-slate-50">
              {notificationsList.map((n) => (
                <div key={n.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-400">
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-md uppercase font-black">{n.type || 'Announcement'}</span>
                    <span>{n.time || 'Just now'}</span>
                  </div>
                  <h4 className="text-xs font-black text-slate-900">{n.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.message || 'Important update regarding your preparation and syllabus schedule.'}</p>
                </div>
              ))}
              {notificationsList.length === 0 && (
                <div className="text-center py-12 text-slate-400 text-xs">No notifications available.</div>
              )}
            </div>

            <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setIsNotificationsOpen(false)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End of Home Modules */}
    </div>
  );
}
