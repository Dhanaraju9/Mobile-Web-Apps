import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { jsPDF } from 'jspdf';
import {
  CurrentAffairsItem,
  CurrentAffairsFact,
  CurrentAffairsMcqPack,
  CurrentAffairsMagazinePdf,
  AppConfig,
  BookmarkItem,
} from '../types';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Crown,
  ExternalLink,
  FileText,
  Globe,
  Lightbulb,
  Link2,
  Loader2,
  Newspaper,
  Search,
  Sparkles,
  Star,
  Target,
  X,
  Eye,
  Play,
  Award,
} from 'lucide-react';
import { isBookmarked, toggleBookmarkCA, fetchBookmarks } from '../services/bookmarkService';
import MathText from './MathText';
import { useMcqFontSize } from '../lib/mcqFontStore';
import { McqFontControls } from './McqFontControls';
import { getCuratedCurrentAffairsImage } from '../lib/subjectVisuals';
import InAppPdfViewer from './InAppPdfViewer';
import CurrentAffairsMcqRunner from './CurrentAffairsMcqRunner';

interface CurrentAffairsViewProps {
  activeApp: AppConfig;
  currentAffairs?: CurrentAffairsItem[];
  caFacts?: CurrentAffairsFact[];
  caMcqPacks?: CurrentAffairsMcqPack[];
  caMagazines?: CurrentAffairsMagazinePdf[];
  onBackToHome: () => void;
  selectedLanguage: string;
  onLanguageChange?: (lang: string) => void;
  isDesktopMode?: boolean;
  onOpenPracticeAppearance?: () => void;
}

type ActiveSection = 'hub' | 'articles' | 'facts' | 'mcqs' | 'pdfs';

interface ExternalPreviewState {
  loading: boolean;
  error: string | null;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  paragraphs?: string[];
  url?: string;
}

const DEFAULT_EDITORIAL_ARTICLES: CurrentAffairsItem[] = [
  {
    id: 'default-ca-viksit-bharat-2047',
    appIds: ['all'],
    language: 'en',
    category: 'National',
    month: 'November 2026',
    title: "India's Next-Gen Reforms for Viksit Bharat 2047",
    summary:
      'Comprehensive policy roadmap targeting digital public infrastructure, green energy corridors, semiconductor manufacturing, and inclusive governance ahead of India’s centenary.',
    content:
      'The Viksit Bharat 2047 vision outlines a multi-decade structural reform agenda aimed at transforming India into a developed, high-income, and sustainable economy by 2047.\n\nKey pillars include expanding Digital Public Infrastructure (DPI) across healthcare and agriculture, scaling renewable energy capacity past 500 GW, accelerating domestic semiconductor and defence manufacturing under Make in India, and modernising logistics through PM Gati Shakti.\n\nFor competitive exams, aspirants should focus on fiscal consolidation targets, cooperative federalism initiatives through NITI Aayog, and human capital indicators across education and skilling.',
    imageUrl:
      'https://images.unsplash.com/photo-1532375810709-75b1da00537c?auto=format&fit=crop&w=640&q=80',
    sourceName: 'PIB India',
    publishedDate: '15 Nov 2026',
    startDate: '2026-11-15T00:00:00Z',
    status: 'published',
    examRelevance:
      'High-priority topic for UPSC, APPSC Group 1 & 2 Prelims and Mains (Indian Economy, Governance & Public Policy).',
    keyFacts: [
      'Targets $30 trillion economy milestone by India’s 100th year of Independence in 2047.',
      'Focuses on four core pillars: Yuva (Youth), Garib (Poor), Mahila (Women), and Annadata (Farmers).',
      'Integrates PM Gati Shakti National Master Plan for multimodal infrastructure connectivity.',
    ],
  },
  {
    id: 'default-ca-isro-space-mission',
    appIds: ['all'],
    language: 'en',
    category: 'Science & Technology',
    month: 'November 2026',
    title: "ISRO's Latest Space Mission and Achievements",
    summary:
      'ISRO advances human spaceflight milestones under Gaganyaan alongside next-generation launch vehicles and deep-space Earth observation satellites.',
    content:
      'The Indian Space Research Organisation (ISRO) has achieved major technical milestones across human-rated launch vehicles, reusable rocket testing, and precision orbital docking.\n\nFollowing the historic Chandrayaan-3 lunar south-pole landing and Aditya-L1 solar observatory placement at Lagrange Point L1, ISRO has accelerated uncrewed test flights for the Gaganyaan programme, validated the Reusable Launch Vehicle (RLV) Pushpak autonomous landing, and expanded commercial launches via NewSpace India Limited (NSIL).\n\nUpcoming missions include Bharatiya Antariksh Station (BAS) modular assembly and the Venus Orbiter Mission (Shukrayaan).',
    imageUrl:
      'https://images.unsplash.com/photo-1517976487492-5750f3195933?auto=format&fit=crop&w=640&q=80',
    sourceName: 'ISRO Press Release',
    publishedDate: '14 Nov 2026',
    startDate: '2026-11-14T00:00:00Z',
    status: 'published',
    examRelevance:
      'Frequently tested in Prelims Science & Technology sections (Launch Vehicles, Orbits, Satellites & Space Agencies).',
    keyFacts: [
      'LVM3 (Human-Rated HLVM3) serves as the primary launch vehicle for the Gaganyaan crewed mission.',
      'RLV-LEX Pushpak demonstrated autonomous runway landing capabilities.',
      'Bharatiya Antariksh Station (BAS) first module is targeted for orbital deployment by 2028.',
    ],
  },
  {
    id: 'default-ca-polity-amendments',
    appIds: ['all'],
    language: 'en',
    category: 'Polity',
    month: 'November 2026',
    title: 'Major Amendments in Indian Polity and Governance',
    summary:
      'Exam-focused breakdown of landmark Constitutional Amendments, Parliamentary committee recommendations, and Supreme Court constitutional bench verdicts.',
    content:
      'Recent constitutional and statutory reforms have reshaped electoral representation, cooperative federalism, and judicial administration in India.\n\nKey focus areas include the 106th Constitutional Amendment Act (Nari Shakti Vandan Adhiniyam) providing 33% reservation for women in Lok Sabha and State Legislative Assemblies, implementation of the three new criminal justice codes (BNS, BNSS, BSA), and Supreme Court rulings clarifying Article 370, electoral transparency, and sub-classification of scheduled categories.\n\nAspirants should revise Article 368 amendment procedures (simple, special, and special majority with state ratification) alongside recent Law Commission reports.',
    imageUrl:
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=640&q=80',
    sourceName: 'PRS Legislative Research',
    publishedDate: '13 Nov 2026',
    startDate: '2026-11-13T00:00:00Z',
    status: 'published',
    examRelevance:
      'Essential for Indian Polity, Constitution, Governance, and Judicial Review questions in Prelims & Mains.',
    keyFacts: [
      '106th Constitutional Amendment Act reserves one-third of seats for women in Lok Sabha & State Assemblies.',
      'Article 368 governs the procedure for amending the Constitution of India.',
      'Bharatiya Nyaya Sanhita (BNS), BNSS, and BSA replaced the colonial-era IPC, CrPC, and Evidence Act.',
    ],
  },
];

const DEFAULT_QUICK_FACTS: CurrentAffairsFact[] = [
  {
    id: 'default-fact-1',
    appIds: ['all'],
    title: 'Key Economic & Budget Highlights (2026-27)',
    category: 'Economy',
    month: 'November 2026',
    publishedDate: '15 Nov 2026',
    sourceName: 'Ministry of Finance',
    examFocus: 'Prelims & Mains Economy',
    status: 'published',
    points: [
      'Capital expenditure allocation continues strong focus on railways, highways, and green hydrogen missions.',
      'UPI crossed record monthly transaction volumes while expanding cross-border interoperability in Asia & Europe.',
      'RBI Monetary Policy Committee (MPC) maintains inflation targeting band of 4% (+/- 2%).',
    ],
  },
  {
    id: 'default-fact-2',
    appIds: ['all'],
    title: 'Science, Space & Defence Milestones',
    category: 'Science & Technology',
    month: 'November 2026',
    publishedDate: '14 Nov 2026',
    sourceName: 'ISRO / DRDO',
    examFocus: 'Science & Tech One-Liners',
    status: 'published',
    points: [
      'Aditya-L1 continuously monitors solar coronal mass ejections from the Sun-Earth L1 halo orbit.',
      'India’s National Quantum Mission focuses on intermediate-scale quantum computers and secure communications.',
      'Indigenous aircraft carrier INS Vikrant strengthens blue-water maritime capability in the Indo-Pacific.',
    ],
  },
  {
    id: 'default-fact-3',
    appIds: ['all'],
    title: 'Constitutional Articles & Governance Quick Revision',
    category: 'Polity',
    month: 'November 2026',
    publishedDate: '13 Nov 2026',
    sourceName: 'Constitution of India',
    examFocus: 'High-Yield Polity',
    status: 'published',
    points: [
      'Article 280 provides for the Finance Commission constituted every five years by the President of India.',
      'Article 324 vests superintendence, direction, and control of elections in the Election Commission of India.',
      '106th Amendment Act introduced Articles 330A and 332A for women’s reservation in legislatures.',
    ],
  },
];

const DEFAULT_SAMPLE_MCQ_PACK: CurrentAffairsMcqPack = {
  id: 'default-sample-nov-2026',
  appIds: ['all'],
  title: 'November 2026 Current Affairs Practice Set',
  month: 'November',
  year: '2026',
  category: 'Mixed',
  description: 'Sample high-yield current affairs MCQs. Admin monthly JSON uploads appear right here automatically.',
  publishedDate: '15 Nov 2026',
  status: 'published',
  questions: [
    {
      id: 'sample-q1',
      questionText: 'Which Constitutional Amendment Act provides 33% reservation for women in the Lok Sabha and State Legislative Assemblies?',
      options: {
        A: '104th Constitutional Amendment Act',
        B: '105th Constitutional Amendment Act',
        C: '106th Constitutional Amendment Act',
        D: '107th Constitutional Amendment Act',
      },
      correctOption: 'C',
      explanation: 'The 106th Constitutional Amendment Act (Nari Shakti Vandan Adhiniyam) provides one-third reservation for women in the Lok Sabha, State Legislative Assemblies, and the Legislative Assembly of NCT of Delhi.',
      category: 'Polity',
    },
    {
      id: 'sample-q2',
      questionText: 'At which Lagrange point is ISRO’s Aditya-L1 solar observatory stationed?',
      options: {
        A: 'Lagrange Point L1',
        B: 'Lagrange Point L2',
        C: 'Lagrange Point L4',
        D: 'Lagrange Point L5',
      },
      correctOption: 'A',
      explanation: 'Aditya-L1 is positioned in a halo orbit around the Sun-Earth Lagrange Point L1, roughly 1.5 million km from Earth, enabling uninterrupted solar observation.',
      category: 'Science & Technology',
    },
    {
      id: 'sample-q3',
      questionText: 'Which Article of the Indian Constitution deals with the constitution of the Finance Commission?',
      options: {
        A: 'Article 263',
        B: 'Article 279A',
        C: 'Article 280',
        D: 'Article 324',
      },
      correctOption: 'C',
      explanation: 'Article 280 empowers the President of India to constitute a Finance Commission every five years to recommend the distribution of tax revenues between the Union and States.',
      category: 'Polity',
    },
    {
      id: 'sample-q4',
      questionText: 'PM Gati Shakti National Master Plan is primarily focused on which of the following?',
      options: {
        A: 'Integrated multimodal infrastructure and logistics connectivity',
        B: 'Crop insurance for rain-fed agriculture',
        C: 'Primary school digital classrooms',
        D: 'Deep-sea mineral extraction',
      },
      correctOption: 'A',
      explanation: 'PM Gati Shakti brings together multiple ministries onto a unified GIS platform for coordinated planning and execution of multimodal infrastructure and logistics projects.',
      category: 'Economy',
    },
    {
      id: 'sample-q5',
      questionText: 'What is the name of ISRO’s Reusable Launch Vehicle autonomous landing demonstrator?',
      options: {
        A: 'Gagan',
        B: 'Pushpak',
        C: 'Vyommitra',
        D: 'Vikram',
      },
      correctOption: 'B',
      explanation: 'ISRO named its winged Reusable Launch Vehicle demonstrator "Pushpak", which successfully completed multiple autonomous Runway Landing Experiments (RLV-LEX).',
      category: 'Science & Technology',
    },
  ],
};

function matchesAppTarget(appIds: string[] | undefined, activeApp: AppConfig): boolean {
  if (!appIds || appIds.length === 0) return true;
  return (
    appIds.includes('all') ||
    appIds.includes('all-india') ||
    appIds.includes(activeApp?.id) ||
    (Boolean(activeApp?.countryId) &&
      (appIds.includes(activeApp.countryId!) || appIds.includes(`all-${activeApp.countryId}`)))
  );
}

function getCategoryBadgeStyle(category?: string): string {
  const c = (category || 'National').toLowerCase();
  if (c.includes('science') || c.includes('tech') || c.includes('space')) {
    return 'bg-[#D7EAFF] text-[#114A94] border border-[#A8CCF8]';
  }
  if (c.includes('polity') || c.includes('governance') || c.includes('constit')) {
    return 'bg-[#EAE0FF] text-[#52279B] border border-[#CBB5FA]';
  }
  if (c.includes('econ') || c.includes('budget') || c.includes('bank')) {
    return 'bg-[#FDEBC2] text-[#8E4F07] border border-[#EDC678]';
  }
  if (c.includes('inter') || c.includes('world') || c.includes('global')) {
    return 'bg-[#D6F1FE] text-[#05527A] border border-[#9CD8F8]';
  }
  if (c.includes('state') || c.includes('ap') || c.includes('telangana')) {
    return 'bg-[#FFE0EE] text-[#9A144A] border border-[#F8B4D2]';
  }
  if (c.includes('sport') || c.includes('award')) {
    return 'bg-[#FFE7CF] text-[#B53D0A] border border-[#F8BE8C]';
  }
  return 'bg-[#D6F5E7] text-[#0E5C3E] border border-[#9EDEC1]';
}

function getCategoryCardSurface(category?: string): { card: string; dateBadge: string; arrow: string } {
  const c = (category || 'National').toLowerCase();
  if (c.includes('science') || c.includes('tech') || c.includes('space')) {
    return {
      card: 'bg-gradient-to-br from-[#ECF5FF] via-[#F2F7FF] to-[#E4EFFF] border-[#B8D5F9] hover:border-[#7DB3F5]',
      dateBadge: 'bg-[#DCEBFF] text-[#154A8A]',
      arrow: 'bg-[#DCEBFF] group-hover:bg-[#1757A8] text-[#1757A8] group-hover:text-white',
    };
  }
  if (c.includes('polity') || c.includes('governance') || c.includes('constit')) {
    return {
      card: 'bg-gradient-to-br from-[#F4EEFF] via-[#F7F3FF] to-[#ECE4FF] border-[#D3C1FA] hover:border-[#A888F2]',
      dateBadge: 'bg-[#EAE0FF] text-[#52279B]',
      arrow: 'bg-[#EAE0FF] group-hover:bg-[#5B32A3] text-[#5B32A3] group-hover:text-white',
    };
  }
  if (c.includes('econ') || c.includes('budget') || c.includes('bank')) {
    return {
      card: 'bg-gradient-to-br from-[#FFF7DF] via-[#FFFBEF] to-[#FDEFC7] border-[#ECD08A] hover:border-[#D9A744]',
      dateBadge: 'bg-[#FDEBC2] text-[#8E4F07]',
      arrow: 'bg-[#FDEBC2] group-hover:bg-[#B4690E] text-[#B4690E] group-hover:text-white',
    };
  }
  if (c.includes('inter') || c.includes('world') || c.includes('global')) {
    return {
      card: 'bg-gradient-to-br from-[#E6F7FF] via-[#F0FAFF] to-[#DCF2FC] border-[#A9DCF5] hover:border-[#5BB5E5]',
      dateBadge: 'bg-[#D6F1FE] text-[#05527A]',
      arrow: 'bg-[#D6F1FE] group-hover:bg-[#07699C] text-[#07699C] group-hover:text-white',
    };
  }
  if (c.includes('state') || c.includes('ap') || c.includes('telangana')) {
    return {
      card: 'bg-gradient-to-br from-[#FFF0F6] via-[#FFF5F9] to-[#FFE3EF] border-[#F4C2D7] hover:border-[#E285AD]',
      dateBadge: 'bg-[#FFE0EE] text-[#9A144A]',
      arrow: 'bg-[#FFE0EE] group-hover:bg-[#BE185D] text-[#BE185D] group-hover:text-white',
    };
  }
  if (c.includes('sport') || c.includes('award')) {
    return {
      card: 'bg-gradient-to-br from-[#FFF3E6] via-[#FFF8F0] to-[#FFE7D0] border-[#F4C79C] hover:border-[#E69348]',
      dateBadge: 'bg-[#FFE7CF] text-[#B53D0A]',
      arrow: 'bg-[#FFE7CF] group-hover:bg-[#C2410C] text-[#C2410C] group-hover:text-white',
    };
  }
  return {
    card: 'bg-gradient-to-br from-[#EAFBF3] via-[#F2FDF7] to-[#DEF7EB] border-[#AEDFC7] hover:border-[#5DBB8E]',
    dateBadge: 'bg-[#D6F5E7] text-[#0E5C3E]',
    arrow: 'bg-[#D6F5E7] group-hover:bg-[#0D5D46] text-[#0D5D46] group-hover:text-white',
  };
}

function formatEditorialDate(dateStr?: string): string {
  if (!dateStr) return '15 Nov 2026';
  // Already looks like "15 Nov 2026"
  if (/^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}$/.test(dateStr.trim())) {
    return dateStr.trim();
  }
  const parsed = new Date(dateStr);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return dateStr;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Golden Lotus Divider Emblem SVG
function LotusEmblem({ className = 'w-6 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 26" fill="none" className={className} aria-hidden="true">
      <path
        d="M18 3C16.1 8.2 15.2 13.5 18 19.5C20.8 13.5 19.9 8.2 18 3Z"
        fill="url(#lotusGoldCenter)"
      />
      <path
        d="M16.5 19.2C11.2 16.5 7.4 11.4 8.2 6.8C12.3 9.2 15.2 13.6 16.5 19.2Z"
        fill="url(#lotusGoldSide)"
      />
      <path
        d="M19.5 19.2C24.8 16.5 28.6 11.4 27.8 6.8C23.7 9.2 20.8 13.6 19.5 19.2Z"
        fill="url(#lotusGoldSide)"
      />
      <path
        d="M15.2 20.8C9.8 20.6 5.2 18.2 3.5 14.8C8.1 14.8 12.2 17 15.2 20.8Z"
        fill="#D6A84E"
        opacity="0.88"
      />
      <path
        d="M20.8 20.8C26.2 20.6 30.8 18.2 32.5 14.8C27.9 14.8 23.8 17 20.8 20.8Z"
        fill="#D6A84E"
        opacity="0.88"
      />
      <ellipse cx="18" cy="22.4" rx="5.5" ry="1.3" fill="#C9963A" opacity="0.7" />
      <defs>
        <linearGradient id="lotusGoldCenter" x1="18" y1="3" x2="18" y2="19.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E6BD63" />
          <stop offset="1" stopColor="#BA842A" />
        </linearGradient>
        <linearGradient id="lotusGoldSide" x1="18" y1="6.8" x2="18" y2="19.2" gradientUnits="userSpaceOnUse">
          <stop stopColor="#DFB357" />
          <stop offset="1" stopColor="#B8822A" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Header Calendar Icon SVG matching screenshot
function HeaderCalendarIcon() {
  return (
    <svg viewBox="0 0 28 28" fill="none" className="w-6 h-6 sm:w-7 sm:h-7 shrink-0" aria-hidden="true">
      <rect x="2.5" y="5" width="23" height="20" rx="4.5" stroke="#094A40" strokeWidth="2.2" fill="#FBF6EA" />
      <path d="M2.5 10.5H25.5" stroke="#094A40" strokeWidth="2" />
      <path d="M8.5 2.5V6.5" stroke="#094A40" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M19.5 2.5V6.5" stroke="#094A40" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="7" y="13.5" width="3" height="2.8" rx="0.8" fill="#094A40" />
      <rect x="12.5" y="13.5" width="3" height="2.8" rx="0.8" fill="#094A40" />
      <rect x="18" y="13.5" width="3" height="2.8" rx="0.8" fill="#094A40" />
      <rect x="7" y="18.2" width="3" height="2.8" rx="0.8" fill="#094A40" />
      <rect x="12.5" y="18.2" width="3" height="2.8" rx="0.8" fill="#094A40" />
      <rect x="18" y="18.2" width="3" height="2.8" rx="0.8" fill="#094A40" />
    </svg>
  );
}

// Bespoke Feature Card Icons matching screenshot
function ArticlesFeatureIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11 sm:w-14 sm:h-14 drop-shadow-xs" aria-hidden="true">
      {/* Folded newspaper back */}
      <rect x="8" y="14" width="32" height="36" rx="4" fill="#177865" />
      {/* Main white newspaper sheet */}
      <rect x="12" y="10" width="34" height="40" rx="4.5" fill="#FFFFFF" stroke="#146E5D" strokeWidth="2" />
      {/* Green masthead */}
      <rect x="16" y="14.5" width="26" height="5.5" rx="1.5" fill="#15816C" />
      {/* Left photo block */}
      <rect x="16" y="23" width="11" height="10" rx="1.5" fill="#9BD7C7" />
      {/* Right lines */}
      <rect x="30" y="23.5" width="12" height="2.4" rx="1.2" fill="#469A87" />
      <rect x="30" y="28" width="10" height="2.4" rx="1.2" fill="#77BCA9" />
      <rect x="16" y="36" width="16" height="2.4" rx="1.2" fill="#77BCA9" />
      <rect x="16" y="41" width="12" height="2.4" rx="1.2" fill="#A5D6C8" />
      {/* Overlapping Earth Globe */}
      <circle cx="44" cy="42" r="12.5" fill="url(#artGlobeGrad)" stroke="#0D4F43" strokeWidth="1.6" />
      <path d="M35.5 39C38 37.5 40.5 38.5 41.2 41C41.8 43.2 40.2 46 42 48.5" stroke="#A7F3D0" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <path d="M46 32.5C47.5 35.5 49.5 37 52 38C50.2 40.5 48.5 42.5 49 46" stroke="#A7F3D0" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="44" cy="42" rx="12" ry="5" stroke="#D1FAE5" strokeWidth="0.9" opacity="0.55" />
      <defs>
        <radialGradient id="artGlobeGrad" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(40 37) rotate(45) scale(20)">
          <stop stopColor="#34D399" />
          <stop offset="0.55" stopColor="#0F766E" />
          <stop offset="1" stopColor="#064E3B" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function FactsFeatureIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11 sm:w-14 sm:h-14 drop-shadow-xs" aria-hidden="true">
      <circle cx="32" cy="32" r="23" fill="url(#factGlowBg)" stroke="#D7A13B" strokeWidth="1.5" />
      {/* Rays */}
      <path d="M32 12V15M44 17L41.8 19.2M20 17L22.2 19.2M49 28H46M18 28H15" stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
      {/* Bulb */}
      <path
        d="M32 18.5C26.2 18.5 21.8 23 21.8 28.5C21.8 32 23.6 34.8 25.8 37C26.8 38 27.3 39.2 27.5 40.8H36.5C36.7 39.2 37.2 38 38.2 37C40.4 34.8 42.2 32 42.2 28.5C42.2 23 37.8 18.5 32 18.5Z"
        fill="#FFFDF5"
        stroke="#B87A19"
        strokeWidth="1.8"
      />
      {/* Filament */}
      <path d="M29 31.5L31 28.5L33 31.5L35 28.5M32 31.5V39.5" stroke="#D99422" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      {/* Base */}
      <rect x="27.2" y="41.5" width="9.6" height="3.2" rx="1.4" fill="#E3B353" stroke="#A66D14" strokeWidth="1.2" />
      <rect x="28.6" y="45.2" width="6.8" height="2.8" rx="1.4" fill="#B87A19" />
      <defs>
        <radialGradient id="factGlowBg" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 26) rotate(90) scale(30)">
          <stop stopColor="#FDE68A" />
          <stop offset="0.55" stopColor="#E4A838" />
          <stop offset="1" stopColor="#BA7A1B" />
        </radialGradient>
      </defs>
    </svg>
  );
}

function McqsFeatureIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11 sm:w-14 sm:h-14 drop-shadow-xs" aria-hidden="true">
      <circle cx="30" cy="34" r="20" fill="#5D4BBF" />
      <circle cx="30" cy="34" r="15" fill="#F8F7FF" />
      <circle cx="30" cy="34" r="10.2" fill="#5D4BBF" />
      <circle cx="30" cy="34" r="5.5" fill="#FFFFFF" />
      <circle cx="30" cy="34" r="2.6" fill="#3B2B96" />
      {/* Dart */}
      <path d="M31.5 32.5L51 13" stroke="#2D1E75" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M45 13.5L52.5 11.5L50.5 19L46.5 17.5L45 13.5Z" fill="#7C3AED" stroke="#3B2B96" strokeWidth="1.2" />
      <path d="M47 11.5L54.5 9.5L52.5 17" stroke="#A78BFA" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function PdfFeatureIcon() {
  return (
    <svg viewBox="0 0 64 64" fill="none" className="w-11 h-11 sm:w-14 sm:h-14 drop-shadow-xs" aria-hidden="true">
      <path
        d="M16 10C16 7.8 17.8 6 20 6H38.5L50 17.5V52C50 54.2 48.2 56 46 56H20C17.8 56 16 54.2 16 52V10Z"
        fill="url(#pdfRedGrad)"
        stroke="#B91C1C"
        strokeWidth="1.5"
      />
      <path d="M38.5 6V15.5C38.5 16.6 39.4 17.5 40.5 17.5H50L38.5 6Z" fill="#FCA5A5" />
      <rect x="19.5" y="30" width="27" height="14" rx="3" fill="#991B1B" opacity="0.28" />
      <text
        x="33"
        y="41.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13.5"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="0.5"
      >
        PDF
      </text>
      <defs>
        <linearGradient id="pdfRedGrad" x1="16" y1="6" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EF4444" />
          <stop offset="1" stopColor="#C82828" />
        </linearGradient>
      </defs>
    </svg>
  );
}

// Bespoke Quick Study Stacked Emerald Books + Olive Branch SVG matching screenshot
function QuickStudyBooksIllustration() {
  return (
    <svg viewBox="0 0 185 88" fill="none" className="w-[120px] h-[60px] sm:w-[165px] sm:h-[80px] shrink-0" aria-hidden="true">
      {/* Soft warm shadow */}
      <ellipse cx="118" cy="76" rx="54" ry="8" fill="#C9B98A" opacity="0.35" />
      {/* Olive branch left */}
      <path d="M56 76C48 64 42 46 37 22" stroke="#1E563B" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M45 60C32 58 24 52 20 44C29 45 38 50 45 60Z" fill="#2A6E4D" />
      <path d="M41 44C29 40 23 34 21 25C30 28 37 34 41 44Z" fill="#3B845E" />
      <path d="M48 53C56 46 61 38 62 30C54 34 49 42 48 53Z" fill="#2A6E4D" />
      <path d="M40 31C46 25 50 18 49 11C43 16 40 23 40 31Z" fill="#46966B" />
      <path d="M36 22C31 15 31 9 34 4C39 10 40 16 36 22Z" fill="#235E41" />

      {/* Bottom Book */}
      <path d="M72 57L129 66L168 54L113 46L72 57Z" fill="#0A4B3C" />
      <path d="M72 57V68L129 77V66L72 57Z" fill="#0F5F4C" />
      <path d="M129 66V77L167 64.5V54L129 66Z" fill="#F4EBD1" stroke="#B69F6B" strokeWidth="0.9" />
      <path d="M76 61.5L125 69.5" stroke="#E2B95A" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M76 64.8L125 72.8" stroke="#E2B95A" strokeWidth="1" strokeLinecap="round" opacity="0.8" />

      {/* Middle Book */}
      <path d="M76 42L131 50.5L166 39.5L114 32L76 42Z" fill="#0E5A48" />
      <path d="M76 42V53L131 61.5V50.5L76 42Z" fill="#136F59" />
      <path d="M131 50.5V61.5L165 50V39.5L131 50.5Z" fill="#F8F0DA" stroke="#B69F6B" strokeWidth="0.9" />
      <path d="M80 46.5L127 54" stroke="#E7C26B" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M80 49.8L127 57.3" stroke="#E7C26B" strokeWidth="1" strokeLinecap="round" opacity="0.8" />

      {/* Top Book */}
      <path d="M84 26L134 34L165 24.5L116 17.5L84 26Z" fill="#167961" stroke="#0C4A3B" strokeWidth="0.8" />
      <path d="M84 26V36.5L134 44.5V34L84 26Z" fill="#1A8A6F" />
      <path d="M134 34V44.5L164 34.5V24.5L134 34Z" fill="#FBF4E1" stroke="#B69F6B" strokeWidth="0.9" />
      {/* Gold frame on top cover */}
      <path d="M95 25.5L132 31.2L154 24.5L117 19.5L95 25.5Z" stroke="#E8C46D" strokeWidth="1" opacity="0.85" />
      <path d="M88 30.5L130 37.2" stroke="#F0CE7A" strokeWidth="1.5" strokeLinecap="round" />
      {/* Bookmark ribbon */}
      <path d="M148 39V49L151.5 46.5L155 49V37" fill="#D49A30" />
    </svg>
  );
}

// Bespoke Hero Poster Illustration (Parliament + Rolled "CURRENT AFFAIRS" Newspaper + Globe + Pen)
function HeroPosterArtwork() {
  return (
    <svg
      viewBox="0 0 420 220"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      className="absolute right-0 top-0 bottom-0 h-full w-[66%] sm:w-[58%] lg:w-[52%] xl:w-[48%] pointer-events-none select-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="skyWarm" x1="120" y1="0" x2="420" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A594E" stopOpacity="0" />
          <stop offset="0.32" stopColor="#65A7AC" stopOpacity="0.55" />
          <stop offset="0.68" stopColor="#B8D8E6" stopOpacity="0.92" />
          <stop offset="1" stopColor="#F4E2B6" stopOpacity="0.98" />
        </linearGradient>
        <linearGradient id="sandstone" x1="250" y1="65" x2="410" y2="160" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E6BA7A" />
          <stop offset="0.55" stopColor="#C99252" />
          <stop offset="1" stopColor="#9D6733" />
        </linearGradient>
        <linearGradient id="paperSheet" x1="160" y1="120" x2="310" y2="220" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFDF5" />
          <stop offset="0.7" stopColor="#F4EBD6" />
          <stop offset="1" stopColor="#DFCFAF" />
        </linearGradient>
        <radialGradient id="heroGlobe" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(335 152) rotate(40) scale(55)">
          <stop stopColor="#60B6D8" />
          <stop offset="0.55" stopColor="#26799E" />
          <stop offset="1" stopColor="#0E445C" />
        </radialGradient>
        <linearGradient id="goldRibbon" x1="70" y1="220" x2="290" y2="110" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D6A03E" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#F2CE74" />
          <stop offset="1" stopColor="#D89F38" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id="leftBlend" x1="0" y1="110" x2="185" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#07453E" />
          <stop offset="0.55" stopColor="#07453E" stopOpacity="0.78" />
          <stop offset="1" stopColor="#07453E" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Sunlit sky backdrop */}
      <rect x="90" y="0" width="330" height="220" fill="url(#skyWarm)" />
      {/* Soft clouds */}
      <ellipse cx="245" cy="48" rx="68" ry="20" fill="#FFFFFF" opacity="0.45" />
      <ellipse cx="360" cy="34" rx="58" ry="18" fill="#FFFDF5" opacity="0.65" />
      <ellipse cx="315" cy="68" rx="75" ry="16" fill="#FFF8E3" opacity="0.45" />

      {/* Indian Flagpole & Tricolour */}
      <line x1="305" y1="18" x2="305" y2="70" stroke="#7A5A32" strokeWidth="2.2" />
      <path d="M306 20C318 18 326 24 337 22V28C326 30 318 24 306 26V20Z" fill="#FF9933" />
      <path d="M306 26C318 24 326 30 337 28V34C326 36 318 30 306 32V26Z" fill="#FFFFFF" />
      <path d="M306 32C318 30 326 36 337 34V40C326 42 318 36 306 38V32Z" fill="#138808" />
      <circle cx="321" cy="29.5" r="2.2" stroke="#000080" strokeWidth="0.9" fill="none" />

      {/* Indian Parliament (Sansad Bhavan) Dome & Curved Colonnade */}
      <path d="M274 74C282 58 328 58 336 74H274Z" fill="#C79155" stroke="#8C5928" strokeWidth="1" />
      <rect x="260" y="72" width="90" height="10" rx="2" fill="#D9A86A" />
      {/* Curved upper cornice */}
      <path d="M180 105C225 78 345 72 420 96V166H180V105Z" fill="url(#sandstone)" />
      {/* Upper dark rim */}
      <path d="M180 105C225 78 345 72 420 96" stroke="#F6D89E" strokeWidth="3.5" fill="none" />
      <path d="M180 113C225 88 345 82 420 104" stroke="#804E22" strokeWidth="2" fill="none" />
      {/* Classical Columns */}
      {Array.from({ length: 16 }).map((_, i) => {
        const x = 192 + i * 14.5;
        const archLift = Math.sin((i / 15) * Math.PI) * 14;
        const topY = 111 - archLift;
        return (
          <g key={i}>
            <rect x={x} y={topY} width="6.5" height={54 + archLift} fill="#6B3E17" opacity="0.72" />
            <rect x={x + 6.5} y={topY} width="6.5" height={54 + archLift} fill="#E9C284" />
          </g>
        );
      })}
      {/* Lush green trees at parliament base */}
      <ellipse cx="185" cy="158" rx="34" ry="20" fill="#185936" />
      <ellipse cx="218" cy="162" rx="28" ry="17" fill="#237043" />
      <ellipse cx="395" cy="162" rx="32" ry="18" fill="#1C5D39" />

      {/* Flowing Golden Accent Ribbon */}
      <path
        d="M60 218C125 198 165 162 238 124C202 152 158 192 98 220H60Z"
        fill="url(#goldRibbon)"
      />

      {/* Globe */}
      <circle cx="348" cy="166" r="46" fill="url(#heroGlobe)" stroke="#135A73" strokeWidth="1.5" />
      {/* Continents */}
      <path
        d="M322 146C330 138 346 136 355 144C362 150 356 164 345 168C335 171 325 164 322 156Z"
        fill="#4FA853"
        opacity="0.9"
      />
      <path
        d="M356 154C366 148 380 154 385 168C388 178 377 192 366 190C357 188 352 170 356 154Z"
        fill="#62BA5A"
        opacity="0.88"
      />
      <path
        d="M312 168C320 166 332 174 330 188C324 196 312 192 308 180Z"
        fill="#4EA34E"
        opacity="0.85"
      />
      {/* Globe highlight */}
      <ellipse cx="333" cy="144" rx="18" ry="9" transform="rotate(-24 333 144)" fill="#FFFFFF" opacity="0.25" />

      {/* Rolled "CURRENT AFFAIRS" Newspaper */}
      <g transform="rotate(-11 245 176)">
        {/* Paper shadow */}
        <ellipse cx="250" cy="212" rx="92" ry="12" fill="#052E28" opacity="0.45" />
        {/* Main folded body */}
        <path
          d="M174 148C174 139 182 134 192 134H306C316 134 324 143 324 156V214H180V148Z"
          fill="url(#paperSheet)"
          stroke="#B39F7B"
          strokeWidth="1.4"
        />
        {/* Left spiral roll */}
        <ellipse cx="182" cy="184" rx="15" ry="30" fill="#E6D8B8" stroke="#9B8561" strokeWidth="1.3" />
        <ellipse cx="182" cy="184" rx="9" ry="18" fill="#C7B38F" stroke="#7A6545" strokeWidth="1" />
        <ellipse cx="182" cy="184" rx="4" ry="8" fill="#5D4B33" />
        {/* Masthead */}
        <text
          x="252"
          y="157"
          textAnchor="middle"
          fill="#1B2A26"
          fontSize="13.5"
          fontWeight="900"
          fontFamily="Georgia, Merriweather, serif"
          letterSpacing="0.4"
        >
          CURRENT AFFAIRS
        </text>
        <line x1="201" y1="163" x2="306" y2="163" stroke="#364540" strokeWidth="1.3" />
        {/* Newspaper text columns */}
        <rect x="202" y="170" width="28" height="3.2" rx="1" fill="#4B5550" opacity="0.8" />
        <rect x="202" y="176" width="26" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="202" y="181" width="28" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="202" y="186" width="22" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="202" y="191" width="27" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />

        <rect x="238" y="170" width="30" height="3.2" rx="1" fill="#4B5550" opacity="0.8" />
        <rect x="238" y="176" width="29" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="238" y="181" width="26" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="238" y="186" width="30" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="238" y="191" width="24" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />

        <rect x="276" y="170" width="28" height="3.2" rx="1" fill="#4B5550" opacity="0.8" />
        <rect x="276" y="176" width="26" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="276" y="181" width="28" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
        <rect x="276" y="186" width="24" height="2.4" rx="1" fill="#6B7570" opacity="0.7" />
      </g>

      {/* Fountain Pen Foreground */}
      <g transform="rotate(-3 330 202)">
        {/* Nib */}
        <path d="M250 205L278 197V210L250 205Z" fill="#E8C060" stroke="#7A5616" strokeWidth="1" />
        <line x1="252" y1="205" x2="272" y2="203.5" stroke="#5A3C0D" strokeWidth="0.9" />
        {/* Collar */}
        <rect x="278" y="196" width="12" height="15" rx="2" fill="#D9A844" />
        {/* Pen barrel */}
        <rect x="290" y="195" width="106" height="17" rx="8.5" fill="#131B20" stroke="#475569" strokeWidth="1" />
        {/* Gold clip & rings */}
        <rect x="330" y="195" width="5" height="17" fill="#E4BA5A" />
        <path d="M335 198H380C383 198 385 199.5 385 201C385 202.5 383 203.5 380 203.5H335V198Z" fill="#F0CB72" />
        {/* Glossy highlight */}
        <line x1="296" y1="199" x2="386" y2="199" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.35" strokeLinecap="round" />
      </g>

      {/* Smooth emerald fade on left so text is crystal clear */}
      <rect x="0" y="0" width="185" height="220" fill="url(#leftBlend)" />
    </svg>
  );
}

// Generate an instant formatted multi-page PDF in memory if Admin hasn't uploaded a PDF yet
function generateFallbackEditionPdf(
  editionTitle: string,
  subtitle: string,
  articles: CurrentAffairsItem[],
  facts: CurrentAffairsFact[]
): Uint8Array {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;

  // Cover header band
  doc.setFillColor(7, 64, 54);
  doc.rect(0, 0, pageWidth, 160, 'F');
  doc.setFillColor(230, 197, 107);
  doc.roundedRect(margin, 32, 136, 22, 11, 11, 'F');
  doc.setTextColor(22, 42, 34);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('MONTHLY EDITION', margin + 22, 46);

  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.text(editionTitle, margin, 94);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(226, 244, 238);
  doc.text(subtitle, margin, 120);
  doc.setFontSize(9.5);
  doc.text('Complete Exam-Oriented Magazine • Articles • Important Facts', margin, 140);

  let y = 195;

  // Articles section
  doc.setTextColor(7, 64, 54);
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.text('Top Current Affairs Articles', margin, y);
  doc.setDrawColor(214, 168, 78);
  doc.setLineWidth(1.2);
  doc.line(margin, y + 6, pageWidth - margin, y + 6);
  y += 26;

  articles.slice(0, 6).forEach((art, idx) => {
    if (y > pageHeight - 130) {
      doc.addPage();
      y = 56;
    }
    doc.setFont('times', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(12, 62, 53);
    const titleLines = doc.splitTextToSize(`${idx + 1}. ${art.title}`, maxWidth);
    doc.text(titleLines, margin, y);
    y += titleLines.length * 16 + 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(150, 110, 35);
    doc.text(`${art.category || 'National'}  |  ${formatEditorialDate(art.publishedDate)}`, margin, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(45, 55, 52);
    const bodyText = (art.content || art.summary || '').replace(/\s+/g, ' ').trim();
    const bodyLines = doc.splitTextToSize(bodyText, maxWidth);
    bodyLines.slice(0, 8).forEach((line: string) => {
      if (y > pageHeight - 55) {
        doc.addPage();
        y = 56;
      }
      doc.text(line, margin, y);
      y += 14;
    });
    y += 14;
  });

  // Quick Study Important Facts Page
  doc.addPage();
  y = 58;
  doc.setFillColor(246, 241, 223);
  doc.roundedRect(margin, y - 20, maxWidth, 42, 8, 8, 'F');
  doc.setTextColor(7, 64, 54);
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.text('Quick Study — Important Facts & Revision Points', margin + 14, y + 6);
  y += 44;

  facts.slice(0, 8).forEach((fact, idx) => {
    if (y > pageHeight - 110) {
      doc.addPage();
      y = 56;
    }
    doc.setFont('times', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(10, 65, 54);
    doc.text(`${idx + 1}. ${fact.title}`, margin, y);
    y += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(45, 55, 52);
    (fact.points || []).forEach((pt) => {
      const ptLines = doc.splitTextToSize(`•  ${pt}`, maxWidth - 10);
      ptLines.forEach((line: string) => {
        if (y > pageHeight - 50) {
          doc.addPage();
          y = 56;
        }
        doc.text(line, margin + 8, y);
        y += 14;
      });
    });
    y += 12;
  });

  const arrayBuffer = doc.output('arraybuffer');
  return new Uint8Array(arrayBuffer);
}

export default function CurrentAffairsView({
  activeApp,
  currentAffairs = [],
  caFacts = [],
  caMcqPacks = [],
  caMagazines = [],
  onBackToHome,
  selectedLanguage,
  onLanguageChange,
  isDesktopMode = false,
  onOpenPracticeAppearance,
}: CurrentAffairsViewProps) {
  const { scaledTextStyle } = useMcqFontSize();

  const [activeSection, setActiveSection] = useState<ActiveSection>('hub');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Sub-view filters
  const [articleCategoryFilter, setArticleCategoryFilter] = useState<string>('All');
  const [articleBookmarkedOnly, setArticleBookmarkedOnly] = useState(false);
  const [factCategoryFilter, setFactCategoryFilter] = useState<string>('All');
  const [mcqMonthFilter, setMcqMonthFilter] = useState<string>('All');
  const [pdfYearFilter, setPdfYearFilter] = useState<string>('All');

  // Active Article / External Link Reader modal
  const [selectedArticle, setSelectedArticle] = useState<CurrentAffairsItem | null>(null);
  const [selectedFactLink, setSelectedFactLink] = useState<CurrentAffairsFact | null>(null);
  const [externalViewMode, setExternalViewMode] = useState<'reader' | 'iframe'>('reader');
  const [externalPreview, setExternalPreview] = useState<ExternalPreviewState>({
    loading: false,
    error: null,
  });

  // Active In-App PDF Viewer state
  const [activePdf, setActivePdf] = useState<{
    title: string;
    subtitle?: string;
    pdfUrl?: string;
    pdfData?: Uint8Array | null;
    fileName?: string;
  } | null>(null);

  // Active Monthly MCQ Runner state
  const [activeMcqPack, setActiveMcqPack] = useState<CurrentAffairsMcqPack | null>(null);
  const [mcqScores, setMcqScores] = useState<Record<string, { score: number; total: number }>>({});

  // Bookmarks state
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);

  useEffect(() => {
    fetchBookmarks('default_user_1', activeApp?.id).then((data) => {
      if (data) setBookmarks(data);
    });
  }, [activeApp?.id]);

  // Filter Admin data for the active app
  const adminArticles = useMemo(() => {
    const safe = Array.isArray(currentAffairs) ? currentAffairs : [];
    const targeted = safe.filter(
      (ca) =>
        ca &&
        ca.status !== 'draft' &&
        ca.status !== 'disabled' &&
        ca.status !== 'expired' &&
        matchesAppTarget(ca.appIds, activeApp)
    );
    const langMatched = targeted.filter(
      (ca) => !ca.language || ca.language === selectedLanguage || selectedLanguage === 'en'
    );
    return langMatched.length > 0 ? langMatched : targeted;
  }, [currentAffairs, activeApp, selectedLanguage]);

  const effectiveArticles = useMemo(
    () => (adminArticles.length > 0 ? adminArticles : DEFAULT_EDITORIAL_ARTICLES),
    [adminArticles]
  );

  const adminFacts = useMemo(() => {
    const safe = Array.isArray(caFacts) ? caFacts : [];
    return safe.filter(
      (f) => f && f.status !== 'draft' && matchesAppTarget(f.appIds, activeApp)
    );
  }, [caFacts, activeApp]);

  const effectiveFacts = useMemo(
    () => (adminFacts.length > 0 ? adminFacts : DEFAULT_QUICK_FACTS),
    [adminFacts]
  );

  const adminMcqPacks = useMemo(() => {
    const safe = Array.isArray(caMcqPacks) ? caMcqPacks : [];
    return safe.filter(
      (p) =>
        p &&
        p.status !== 'draft' &&
        Array.isArray(p.questions) &&
        p.questions.length > 0 &&
        matchesAppTarget(p.appIds, activeApp)
    );
  }, [caMcqPacks, activeApp]);

  const effectiveMcqPacks = useMemo(
    () => (adminMcqPacks.length > 0 ? adminMcqPacks : [DEFAULT_SAMPLE_MCQ_PACK]),
    [adminMcqPacks]
  );

  const adminMagazines = useMemo(() => {
    const safe = Array.isArray(caMagazines) ? caMagazines : [];
    return safe.filter(
      (m) => m && m.status !== 'draft' && matchesAppTarget(m.appIds, activeApp)
    );
  }, [caMagazines, activeApp]);

  // Featured Magazine PDF shown on the Top Hero Poster Banner
  const featuredMagazine = useMemo(() => {
    if (adminMagazines.length === 0) return null;
    return adminMagazines.find((m) => m.isFeaturedPoster) || adminMagazines[0];
  }, [adminMagazines]);

  // Load saved MCQ progress scores from localStorage
  useEffect(() => {
    const loaded: Record<string, { score: number; total: number }> = {};
    effectiveMcqPacks.forEach((pack) => {
      try {
        const raw = localStorage.getItem(`ca_mcq_progress_${pack.id}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.score === 'number' && typeof parsed.total === 'number') {
            loaded[pack.id] = { score: parsed.score, total: parsed.total };
          }
        }
      } catch {
        // ignore storage errors
      }
    });
    setMcqScores(loaded);
  }, [effectiveMcqPacks]);

  // Fetch external article/fact link content inside the app whenever an item with sourceUrl is opened
  const activeExternalUrl = selectedArticle?.sourceUrl || selectedFactLink?.sourceUrl || '';

  useEffect(() => {
    if (!activeExternalUrl || !/^https?:\/\//i.test(activeExternalUrl.trim())) {
      setExternalPreview({ loading: false, error: null });
      return;
    }

    let cancelled = false;
    setExternalViewMode('reader');
    setExternalPreview({ loading: true, error: null, url: activeExternalUrl });

    fetch(`/api/fetch-article-preview?url=${encodeURIComponent(activeExternalUrl.trim())}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Unable to extract article preview');
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) {
          setExternalPreview({
            loading: false,
            error: null,
            title: data.title,
            description: data.description,
            image: data.image,
            siteName: data.siteName,
            paragraphs: Array.isArray(data.paragraphs) ? data.paragraphs : [],
            url: data.url || activeExternalUrl,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setExternalPreview({
            loading: false,
            error: err?.message || 'External source preview unavailable.',
            url: activeExternalUrl,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeExternalUrl]);

  const handleToggleBookmarkItem = async (
    caItem: CurrentAffairsItem,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    const { updatedBookmarks } = await toggleBookmarkCA({
      userId: 'default_user_1',
      appId: activeApp?.id || 'default',
      caItem,
      currentBookmarks: bookmarks,
    });
    setBookmarks(updatedBookmarks);
  };

  // Open a magazine PDF directly inside the in-app PDF viewer
  const handleOpenMagazinePdf = useCallback(
    (mag?: CurrentAffairsMagazinePdf | null) => {
      if (mag && mag.pdfUrl) {
        setActivePdf({
          title: mag.title || `${mag.month} ${mag.year}`,
          subtitle: mag.subtitle || `${mag.month} ${mag.year} • Monthly Current Affairs Magazine`,
          pdfUrl: mag.pdfUrl,
          pdfData: null,
          fileName: mag.fileName || `${mag.month}_${mag.year}_Current_Affairs.pdf`,
        });
        return;
      }

      // Instant fallback edition generated via jsPDF if Admin hasn't uploaded a PDF yet
      const fallbackTitle = 'November 2026';
      const fallbackSubtitle = 'Complete Current Affairs for Your Exam Preparation';
      const pdfBytes = generateFallbackEditionPdf(
        fallbackTitle,
        fallbackSubtitle,
        effectiveArticles,
        effectiveFacts
      );
      setActivePdf({
        title: `${fallbackTitle} — Monthly Edition`,
        subtitle: fallbackSubtitle,
        pdfUrl: undefined,
        pdfData: pdfBytes,
        fileName: 'November_2026_Current_Affairs_Magazine.pdf',
      });
    },
    [effectiveArticles, effectiveFacts]
  );

  // Search filtering across all 4 sections
  const q = searchQuery.trim().toLowerCase();

  const filteredArticles = useMemo(() => {
    return effectiveArticles.filter((item) => {
      if (
        articleCategoryFilter !== 'All' &&
        (item.category || '').toLowerCase() !== articleCategoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (articleBookmarkedOnly && !isBookmarked(bookmarks, 'current_affairs', item.id)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.content || '').toLowerCase().includes(q)
      );
    });
  }, [effectiveArticles, articleCategoryFilter, articleBookmarkedOnly, bookmarks, q]);

  const filteredFacts = useMemo(() => {
    return effectiveFacts.filter((f) => {
      if (
        factCategoryFilter !== 'All' &&
        (f.category || '').toLowerCase() !== factCategoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        (f.category || '').toLowerCase().includes(q) ||
        (f.points || []).some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [effectiveFacts, factCategoryFilter, q]);

  const filteredMcqPacks = useMemo(() => {
    return effectiveMcqPacks.filter((p) => {
      const label = `${p.month} ${p.year}`;
      if (mcqMonthFilter !== 'All' && label !== mcqMonthFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        label.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });
  }, [effectiveMcqPacks, mcqMonthFilter, q]);

  const filteredMagazines = useMemo(() => {
    return adminMagazines.filter((m) => {
      if (pdfYearFilter !== 'All' && m.year !== pdfYearFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.month.toLowerCase().includes(q) ||
        m.year.toLowerCase().includes(q) ||
        (m.subtitle || '').toLowerCase().includes(q)
      );
    });
  }, [adminMagazines, pdfYearFilter, q]);

  const articleCategories = useMemo(() => {
    const set = new Set<string>(['All']);
    effectiveArticles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return Array.from(set);
  }, [effectiveArticles]);

  const factCategories = useMemo(() => {
    const set = new Set<string>(['All']);
    effectiveFacts.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return Array.from(set);
  }, [effectiveFacts]);

  const mcqMonths = useMemo(() => {
    const set = new Set<string>(['All']);
    effectiveMcqPacks.forEach((p) => set.add(`${p.month} ${p.year}`));
    return Array.from(set);
  }, [effectiveMcqPacks]);

  const pdfYears = useMemo(() => {
    const set = new Set<string>(['All']);
    adminMagazines.forEach((m) => {
      if (m.year) set.add(m.year);
    });
    return Array.from(set);
  }, [adminMagazines]);

  const latestHubArticles = useMemo(() => {
    const source = q ? filteredArticles : effectiveArticles;
    return source.slice(0, isDesktopMode ? 6 : 3);
  }, [effectiveArticles, filteredArticles, q, isDesktopMode]);

  const heroEditionTitle = featuredMagazine
    ? featuredMagazine.title || `${featuredMagazine.month} ${featuredMagazine.year}`
    : 'November 2026';

  const heroEditionSubtitle =
    featuredMagazine?.subtitle || 'Complete Current Affairs for Your Exam Preparation';

  const heroEditionBadge = featuredMagazine?.editionBadge || 'MONTHLY EDITION';

  return (
    <div
      className={`relative px-3 sm:px-5 ${isDesktopMode ? 'lg:px-8 rounded-3xl min-h-full' : 'min-h-screen md:min-h-[95vh] md:rounded-3xl lg:rounded-[2.5rem]'} pt-3 ${
        activeSection === 'hub' ? 'pb-12' : 'pb-8'
      } bg-gradient-to-br from-[#D5F4EE] via-[#EFF8E9] via-[#FDF1D7] to-[#DCEBFF] border border-[#BBE4DC]/70 overflow-hidden`}
    >
      {/* Atmospheric Luminous Lagoon & Champagne Orbs */}
      <div
        className="pointer-events-none select-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#6EE7B7]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none select-none absolute top-1/3 -left-24 w-64 h-64 rounded-full bg-[#93C5FD]/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none select-none absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-[#FCD34D]/25 blur-3xl"
        aria-hidden="true"
      />

      {/* Subtle Botanical Corner Watermarks */}
      <svg
        viewBox="0 0 180 180"
        fill="none"
        className="pointer-events-none select-none absolute -top-4 -left-6 w-36 h-36 sm:w-52 sm:h-52 opacity-55"
        aria-hidden="true"
      >
        <path
          d="M-10 35C35 55 68 96 105 130C62 115 24 90 -10 56V35Z"
          fill="#E5C88B"
          opacity="0.45"
        />
        <path
          d="M-5 80C40 94 78 122 124 140C72 138 30 120 -5 102V80Z"
          fill="#8CD4BF"
          opacity="0.45"
        />
      </svg>
      <svg
        viewBox="0 0 200 180"
        fill="none"
        className="pointer-events-none select-none absolute -top-2 -right-4 w-40 h-40 sm:w-56 sm:h-56 opacity-75"
        aria-hidden="true"
      >
        <path
          d="M210 52C172 62 146 92 132 132C168 122 194 94 210 52Z"
          fill="#7BC5B3"
          opacity="0.55"
        />
        <path
          d="M190 48C144 52 112 78 88 124C130 108 164 82 190 48Z"
          fill="#EBD2A0"
          opacity="0.5"
        />
        <path
          d="M206 102C182 104 166 116 154 134C178 128 194 118 206 102Z"
          fill="#93C5FD"
          opacity="0.45"
        />
      </svg>

      {/* Main Editorial Column: full-width in Desktop Mode with Side Navigation Rail, centered editorial max-w-3xl on mobile */}
      <div className={`relative z-10 ${isDesktopMode ? 'w-full max-w-full flex flex-col lg:flex-row gap-5 items-start' : 'mx-auto max-w-3xl'}`}>
        {isDesktopMode && (
          <aside className="hidden lg:flex flex-col w-60 xl:w-64 shrink-0 lg:sticky lg:top-3 rounded-2xl bg-gradient-to-b from-[#E5F8F3]/95 via-[#FBF4E3]/95 to-[#E6EFFF]/95 border-2 border-[#B3DFD5] p-3.5 shadow-md space-y-3.5">
            <div className="rounded-xl bg-gradient-to-r from-[#05443C] via-[#0B5D59] to-[#13547A] p-3 text-white shadow-xs">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#F3D88B] shrink-0" />
                <span className="text-xs font-black tracking-tight truncate">Current Affairs Nav</span>
              </div>
              <p className="text-[10px] text-teal-100 mt-0.5 truncate">Switch sections or filter articles</p>
            </div>

            <nav className="space-y-1.5">
              {[
                {
                  id: 'hub' as const,
                  label: 'Editorial Hub',
                  count: undefined,
                  activeClass: 'from-[#EA580C] to-[#F59E0B] text-white border-transparent shadow-sm',
                  idleClass: 'from-[#FFE8D4] to-[#FFF2DF] text-orange-950 border-orange-200',
                },
                {
                  id: 'articles' as const,
                  label: 'Articles & Analysis',
                  count: effectiveArticles.length,
                  activeClass: 'from-[#059669] to-[#0D9488] text-white border-transparent shadow-sm',
                  idleClass: 'from-[#DDF9EE] to-[#E3FBF8] text-teal-950 border-teal-200',
                },
                {
                  id: 'facts' as const,
                  label: 'Important Facts',
                  count: effectiveFacts.length,
                  activeClass: 'from-[#D97706] to-[#B45309] text-white border-transparent shadow-sm',
                  idleClass: 'from-[#FEF3C7] to-[#FFEDD5] text-amber-950 border-amber-200',
                },
                {
                  id: 'mcqs' as const,
                  label: 'Practice MCQs',
                  count: effectiveMcqPacks.length,
                  activeClass: 'from-[#6D28D9] to-[#4F46E5] text-white border-transparent shadow-sm',
                  idleClass: 'from-[#EFE6FF] to-[#E6EAFF] text-violet-950 border-violet-200',
                },
                {
                  id: 'pdfs' as const,
                  label: 'Monthly PDFs',
                  count: Math.max(1, adminMagazines.length),
                  activeClass: 'from-[#C94444] to-[#E11D48] text-white border-transparent shadow-sm',
                  idleClass: 'from-[#FFE4E6] to-[#FFEBE8] text-rose-950 border-rose-200',
                },
              ].map((nav) => {
                const isActive = activeSection === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setActiveSection(nav.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-extrabold transition-all cursor-pointer bg-gradient-to-r ${
                      isActive ? nav.activeClass : `${nav.idleClass} hover:brightness-97`
                    }`}
                  >
                    <span className="truncate whitespace-nowrap">{nav.label}</span>
                    {nav.count !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums shrink-0 ${
                          isActive ? 'bg-white/25 text-white' : 'bg-white/80 text-slate-800'
                        }`}
                      >
                        {nav.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {activeSection === 'articles' && (
              <div className="pt-2.5 border-t border-[#E4D1B4]/80 space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#074036]">
                    Article Topics
                  </span>
                  <button
                    type="button"
                    onClick={() => setArticleBookmarkedOnly((prev) => !prev)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer transition-colors ${
                      articleBookmarkedOnly
                        ? 'bg-[#08463B] text-[#FAF1D4]'
                        : 'bg-white/80 text-[#08463B] border border-[#DFD1B4]'
                    }`}
                  >
                    {articleBookmarkedOnly ? 'Saved Only' : 'All Saved'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {articleCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setArticleCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-all border ${
                        articleCategoryFilter === cat
                          ? 'bg-[#08463B] text-[#FAF1D4] border-[#08463B]'
                          : 'bg-white/90 text-[#1F4A41] border-[#E4D9C2] hover:bg-[#FCF4E2]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleOpenMagazinePdf(featuredMagazine)}
              className="w-full p-2.5 rounded-xl bg-gradient-to-r from-[#05443C] via-[#0D6256] to-[#13547A] text-white text-left shadow-xs hover:brightness-105 transition-all cursor-pointer flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="text-[9px] font-black uppercase tracking-wider text-[#F3D88B] block">
                  Featured Digest
                </span>
                <span className="text-xs font-extrabold truncate block">{heroEditionTitle}</span>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 text-[#F3D88B]" />
            </button>
          </aside>
        )}

        <div className={isDesktopMode ? 'flex-1 min-w-0 w-full' : 'w-full'}>
        {activeSection === 'hub' ? (
          /* HUB TOP HEADER (Left slot reserved for common side navigation button on mobile) */
          <header className="flex items-center justify-between gap-2.5 pb-2.5">
            {!isDesktopMode && (
              <div className="h-10 w-10 sm:h-11 sm:w-11 shrink-0" aria-hidden="true" />
            )}

            {/* Redesigned Editorial Brand Title Block (slightly smaller, shifted left, vibrant complementary surface) */}
            <div className="flex-1 min-w-0">
              <div className="inline-flex flex-col items-start text-left max-w-full rounded-2xl bg-gradient-to-r from-[#E4F7EE]/95 via-[#FBF5E4]/95 to-[#E3F2FD]/95 border border-[#D8C596]/85 shadow-[0_6px_20px_-8px_rgba(7,66,55,0.18)] px-3.5 py-2 sm:px-4.5 sm:py-2.5 backdrop-blur-xs">
                <div className="flex items-center gap-1.5">
                  <span className="scale-90 origin-left shrink-0">
                    <HeaderCalendarIcon />
                  </span>
                  <span className="font-sans text-[11px] sm:text-[12.5px] font-extrabold uppercase tracking-[0.16em] text-[#B4690E]">
                    Monthly
                  </span>
                  <span className="h-1 w-1 rounded-full bg-[#137963]/70" />
                  <span className="hidden sm:inline-block h-[1.5px] w-7 rounded-full bg-gradient-to-r from-[#D49B35] to-transparent" />
                </div>

                <h1 className="font-['Merriweather',Georgia,serif] font-black text-[#063E34] text-[19px] sm:text-[23px] lg:text-[25px] leading-[1.12] tracking-tight mt-0.5 truncate max-w-full">
                  Current Affairs
                </h1>

                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-[10.5px] sm:text-[11.5px] font-semibold text-[#1D5B4F] tracking-wide">
                    Stay Informed <span className="mx-1 text-[#C58E2B] font-black">•</span> Stay Ahead
                  </p>
                  <LotusEmblem className="w-4 h-3.5 shrink-0 opacity-90" />
                </div>
              </div>
            </div>

            {/* Right Circular Search Button */}
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => {
                  if (prev) setSearchQuery('');
                  return !prev;
                });
              }}
              aria-label="Search Current Affairs"
              title="Search Current Affairs"
              className={`h-10 w-10 sm:h-11 sm:w-11 rounded-full border shadow-[0_2px_8px_rgba(120,90,35,0.08)] flex items-center justify-center transition-all cursor-pointer touch-manipulation shrink-0 active:scale-95 ${
                searchOpen
                  ? 'bg-[#08463B] border-[#08463B] text-[#FAF1D4]'
                  : 'bg-[#FCF6E8] hover:bg-[#F5E9CE] border-[#E9D9B9] text-[#0A4137]'
              }`}
            >
              {searchOpen ? (
                <X className="w-4.5 h-4.5" strokeWidth={2.2} />
              ) : (
                <Search className="w-4.5 h-4.5" strokeWidth={2.2} />
              )}
            </button>
          </header>
        ) : (
          /* SUB-SCREEN TOP BAR: Dedicated left slot for sticky 3-line Menu + generous gap + Back pill + Search */
          <header className="pb-2.5 mb-2.5 border-b border-[#E4D5B7]/80">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-4 min-w-0">
                {/* Exact reserved slot matching Header's sticky 3-line Menu button on mobile */}
                {!isDesktopMode && (
                  <div className="h-10 w-10 sm:h-11 sm:w-11 shrink-0" aria-hidden="true" />
                )}

                <button
                  type="button"
                  onClick={() => setActiveSection('hub')}
                  className="inline-flex items-center justify-center gap-1.5 h-10 sm:h-11 px-4 rounded-full bg-[#FCF6E8] hover:bg-[#F5E9CE] border border-[#E5D2AE] text-[#0A4137] text-xs sm:text-[13px] font-bold shadow-[0_2px_8px_rgba(120,90,35,0.08)] transition-all cursor-pointer active:scale-95 touch-manipulation shrink-0 whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" strokeWidth={2.4} />
                  <span>Back</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSearchOpen((prev) => {
                    if (prev) setSearchQuery('');
                    return !prev;
                  });
                }}
                aria-label="Search"
                title="Search"
                className={`h-10 w-10 sm:h-11 sm:w-11 rounded-full border shadow-[0_2px_8px_rgba(120,90,35,0.08)] flex items-center justify-center transition-all cursor-pointer touch-manipulation shrink-0 active:scale-95 ${
                  searchOpen
                    ? 'bg-[#08463B] border-[#08463B] text-[#FAF1D4]'
                    : 'bg-[#FCF6E8] hover:bg-[#F5E9CE] border-[#E9D9B9] text-[#0A4137]'
                }`}
              >
                {searchOpen ? (
                  <X className="w-4.5 h-4.5" strokeWidth={2.2} />
                ) : (
                  <Search className="w-4.5 h-4.5" strokeWidth={2.2} />
                )}
              </button>
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2 min-w-0">
              <h1 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-[17px] sm:text-[19px] leading-tight truncate">
                {activeSection === 'articles'
                  ? 'Current Affairs Articles'
                  : activeSection === 'facts'
                  ? 'Important Facts'
                  : activeSection === 'mcqs'
                  ? 'Monthly Practice MCQs'
                  : 'Monthly Current Affairs PDFs'}
              </h1>
              <p className="text-[11px] font-semibold text-[#4C6660] shrink-0 whitespace-nowrap">
                {activeSection === 'articles'
                  ? `${filteredArticles.length} articles`
                  : activeSection === 'facts'
                  ? `${filteredFacts.length} facts`
                  : activeSection === 'mcqs'
                  ? `${filteredMcqPacks.length} ${filteredMcqPacks.length === 1 ? 'pack' : 'packs'}`
                  : `${Math.max(1, filteredMagazines.length)} ${Math.max(1, filteredMagazines.length) === 1 ? 'edition' : 'editions'}`}
              </p>
            </div>
          </header>
        )}

        {/* Expandable Live Search Bar */}
        {searchOpen && (
          <div className="mb-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6B7E77] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search articles, facts, MCQs, or monthly PDFs..."
                autoFocus
                className="w-full pl-9 pr-9 py-2 rounded-xl bg-[#FAFDFC] border border-[#B8DDD3] text-xs sm:text-[13px] font-medium text-[#0B3C33] placeholder:text-[#66827B] shadow-xs focus:outline-none focus:border-[#0B5A4D] focus:ring-2 focus:ring-[#0B5A4D]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7E77] hover:text-[#074036] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ==================== MAIN HUB VIEW (100% PIN-TO-PIN MATCH) ==================== */}
        {activeSection === 'hub' && (
          <div className="space-y-4 sm:space-y-5">
            {/* 1. TOP HERO MONTHLY EDITION POSTER BANNER */}
            <section
              onClick={() => handleOpenMagazinePdf(featuredMagazine)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenMagazinePdf(featuredMagazine);
                }
              }}
              className="relative rounded-[20px] overflow-hidden bg-gradient-to-r from-[#05443C] via-[#0B5E5B] to-[#13547A] border border-[#E2C279]/80 shadow-[0_14px_30px_-10px_rgba(7,68,62,0.45)] cursor-pointer group transition-transform active:scale-[0.995]"
            >
              {/* Custom Admin Cover Image (if uploaded) OR Bespoke Editorial Parliament/Newspaper/Globe Illustration */}
              {featuredMagazine?.coverImageUrl ? (
                <>
                  <img
                    src={featuredMagazine.coverImageUrl}
                    alt={heroEditionTitle}
                    referrerPolicy="no-referrer"
                    className="absolute right-0 top-0 bottom-0 h-full w-[64%] object-cover object-center pointer-events-none select-none"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#07453E] via-[#084D45]/90 to-transparent pointer-events-none" />
                </>
              ) : (
                <HeroPosterArtwork />
              )}

              {/* Subtle Decorative Leaf Silhouette on Top-Left of Banner */}
              <svg
                viewBox="0 0 120 120"
                fill="none"
                className="absolute left-28 -top-3 w-36 h-36 opacity-[0.08] pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M60 10C30 35 20 75 45 110C75 95 95 55 60 10Z"
                  fill="#A7F3D0"
                />
              </svg>

              {/* Poster Left Copy & CTA */}
              <div className={`relative z-10 px-4 py-4 sm:px-6 sm:py-6 ${isDesktopMode ? 'lg:px-10 lg:py-8 max-w-[68%] sm:max-w-[62%] lg:max-w-[58%]' : 'max-w-[68%] sm:max-w-[62%]'}`}>
                {/* Golden MONTHLY EDITION Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#E4BE62] via-[#F4DA8A] to-[#DCAC49] text-[#1D281D] shadow-sm">
                  <Crown className="w-3.5 h-3.5 fill-[#1D281D] text-[#1D281D]" />
                  <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.09em]">
                    {heroEditionBadge}
                  </span>
                </div>

                {/* Big White Serif Month & Year */}
                <h2 className={`font-['Merriweather',Georgia,serif] font-bold text-white text-[24px] sm:text-[34px] ${isDesktopMode ? 'lg:text-[40px]' : ''} leading-[1.12] tracking-tight mt-2.5 drop-shadow-[0_2px_6px_rgba(0,0,0,0.28)]`}>
                  {heroEditionTitle}
                </h2>

                {/* Subtitle */}
                <p className={`text-[#E6F4F0] text-[12px] sm:text-[14px] ${isDesktopMode ? 'lg:text-[15px] lg:max-w-xl' : 'max-w-[215px] sm:max-w-[290px]'} font-normal leading-[1.35] mt-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]`}>
                  {heroEditionSubtitle}
                </p>

                {/* Read This Edition -> CTA */}
                <div className="mt-3.5 sm:mt-4">
                  <span className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-gradient-to-r from-[#FCF2D4] via-[#F6E4B1] to-[#EED591] group-hover:brightness-105 text-[#142923] text-[12px] sm:text-[13.5px] font-bold shadow-[0_4px_12px_rgba(0,0,0,0.22)] transition-all">
                    <span>Read This Edition</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </section>

            {/* 2. FOUR FEATURE CARDS ROW (4-Column Grid) */}
            <section className="grid grid-cols-4 gap-2 sm:gap-3.5">
              {/* Card 1: Articles */}
              <button
                type="button"
                onClick={() => setActiveSection('articles')}
                className="relative flex flex-col items-center justify-between text-center rounded-[16px] sm:rounded-[20px] px-1.5 pt-2.5 pb-7 sm:px-3 sm:pt-4 sm:pb-9 bg-gradient-to-b from-[#DDF9EC] via-[#EAFDF4] to-[#CCF3E3] border border-[#96DABF] shadow-[0_4px_14px_rgba(15,82,66,0.08)] hover:shadow-[0_10px_22px_rgba(15,82,66,0.16)] hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div className="flex flex-col items-center">
                  <ArticlesFeatureIcon />
                  <span className="font-['Merriweather',Georgia,serif] font-bold text-[#064137] text-[11.5px] sm:text-[15px] leading-[1.18] mt-1.5 sm:mt-2">
                    Articles
                  </span>
                  <span className="text-[9px] sm:text-[11.5px] text-[#285E52] leading-[1.25] mt-1">
                    All important updates
                  </span>
                </div>
                <span className="absolute right-2 bottom-2 sm:right-2.5 sm:bottom-2.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-gradient-to-br from-[#0F6E5C] to-[#084D40] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
                </span>
              </button>

              {/* Card 2: Important Facts */}
              <button
                type="button"
                onClick={() => setActiveSection('facts')}
                className="relative flex flex-col items-center justify-between text-center rounded-[16px] sm:rounded-[20px] px-1.5 pt-2.5 pb-7 sm:px-3 sm:pt-4 sm:pb-9 bg-gradient-to-b from-[#FEF4D4] via-[#FFF8E4] to-[#FDE6B3] border border-[#E8C56E] shadow-[0_4px_14px_rgba(160,108,24,0.08)] hover:shadow-[0_10px_22px_rgba(160,108,24,0.16)] hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div className="flex flex-col items-center">
                  <FactsFeatureIcon />
                  <span className="font-['Merriweather',Georgia,serif] font-bold text-[#5C3904] text-[11.5px] sm:text-[15px] leading-[1.18] mt-1.5 sm:mt-2">
                    Important Facts
                  </span>
                  <span className="text-[9px] sm:text-[11.5px] text-[#6E4D16] leading-[1.25] mt-1">
                    Quick revision points
                  </span>
                </div>
                <span className="absolute right-2 bottom-2 sm:right-2.5 sm:bottom-2.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-gradient-to-br from-[#D98218] to-[#B45E09] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
                </span>
              </button>

              {/* Card 3: Practice MCQs */}
              <button
                type="button"
                onClick={() => setActiveSection('mcqs')}
                className="relative flex flex-col items-center justify-between text-center rounded-[16px] sm:rounded-[20px] px-1.5 pt-2.5 pb-7 sm:px-3 sm:pt-4 sm:pb-9 bg-gradient-to-b from-[#ECE8FF] via-[#F3F0FF] to-[#DFD9FF] border border-[#BFB3F5] shadow-[0_4px_14px_rgba(74,59,168,0.08)] hover:shadow-[0_10px_22px_rgba(74,59,168,0.16)] hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div className="flex flex-col items-center">
                  <McqsFeatureIcon />
                  <span className="font-['Merriweather',Georgia,serif] font-bold text-[#2E2270] text-[11.5px] sm:text-[15px] leading-[1.18] mt-1.5 sm:mt-2">
                    Practice MCQs
                  </span>
                  <span className="text-[9px] sm:text-[11.5px] text-[#493D82] leading-[1.25] mt-1">
                    Test your knowledge
                  </span>
                </div>
                <span className="absolute right-2 bottom-2 sm:right-2.5 sm:bottom-2.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-gradient-to-br from-[#6347D6] to-[#4330A8] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
                </span>
              </button>

              {/* Card 4: Monthly PDF */}
              <button
                type="button"
                onClick={() => setActiveSection('pdfs')}
                className="relative flex flex-col items-center justify-between text-center rounded-[16px] sm:rounded-[20px] px-1.5 pt-2.5 pb-7 sm:px-3 sm:pt-4 sm:pb-9 bg-gradient-to-b from-[#FFE6EA] via-[#FFF0F2] to-[#FFD5DC] border border-[#F2AEB9] shadow-[0_4px_14px_rgba(190,48,48,0.08)] hover:shadow-[0_10px_22px_rgba(190,48,48,0.16)] hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div className="flex flex-col items-center">
                  <PdfFeatureIcon />
                  <span className="font-['Merriweather',Georgia,serif] font-bold text-[#6E1722] text-[11.5px] sm:text-[15px] leading-[1.18] mt-1.5 sm:mt-2">
                    Monthly PDF
                  </span>
                  <span className="text-[9px] sm:text-[11.5px] text-[#7D3640] leading-[1.25] mt-1">
                    Read the complete magazine
                  </span>
                </div>
                <span className="absolute right-2 bottom-2 sm:right-2.5 sm:bottom-2.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-gradient-to-br from-[#DC3B4C] to-[#B02333] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.5} />
                </span>
              </button>
            </section>

            {/* 3. LATEST ARTICLES SECTION */}
            <section className="pt-1">
              {/* Section Header Row */}
              <div className="flex items-center gap-2 sm:gap-3 mb-3">
                <div className="flex items-center gap-1.5 shrink-0">
                  <LotusEmblem className="w-6 h-5" />
                  <h2 className="font-['Merriweather',Georgia,serif] font-bold text-[#074036] text-[19px] sm:text-[23px] tracking-tight">
                    Latest Articles
                  </h2>
                </div>
                <div className="flex-1 h-[1.2px] bg-gradient-to-r from-[#DEC07D] via-[#E8D29B] to-transparent" />
                <button
                  type="button"
                  onClick={() => setActiveSection('articles')}
                  className="shrink-0 inline-flex items-center gap-1 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#EDF4EC] hover:bg-[#DFECE0] border border-[#CFE0CE] text-[#0D443A] text-[11.5px] sm:text-[12.5px] font-bold transition-colors cursor-pointer"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Article Cards List */}
              <div className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3.5' : 'space-y-2.5 sm:space-y-3'}>
                {latestHubArticles.map((article) => {
                  const thumbSrc =
                    article.imageUrl ||
                    getCuratedCurrentAffairsImage({
                      title: article.title,
                      category: article.category,
                      content: article.content,
                    });
                  const surface = getCategoryCardSurface(article.category);
                  return (
                    <article
                      key={article.id}
                      onClick={() => setSelectedArticle(article)}
                      className={`rounded-[18px] p-2.5 sm:p-3 border shadow-[0_4px_14px_rgba(16,66,58,0.07)] hover:shadow-[0_10px_22px_rgba(7,64,54,0.13)] hover:-translate-y-0.5 transition-all flex items-center gap-3 sm:gap-4 cursor-pointer group ${surface.card}`}
                    >
                      {/* Thumbnail */}
                      <div className="w-[100px] h-[66px] sm:w-[132px] sm:h-[82px] rounded-[12px] overflow-hidden shrink-0 bg-[#D7EDE6] border border-white/60 relative">
                        <img
                          src={thumbSrc}
                          alt={article.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>

                      {/* Headline + Meta */}
                      <div className="flex-1 min-w-0 py-0.5">
                        <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-[13px] sm:text-[15.5px] leading-[1.3] line-clamp-2 group-hover:text-[#0E5C4E] transition-colors">
                          {article.title}
                        </h3>
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] sm:text-[11px] font-semibold tabular-nums ${surface.dateBadge}`}>
                            <Calendar className="w-3 h-3" />
                            {formatEditorialDate(article.publishedDate)}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11.5px] font-semibold ${getCategoryBadgeStyle(
                              article.category
                            )}`}
                          >
                            {article.category || 'National'}
                          </span>
                          {article.sourceUrl && (
                            <span
                              title="Includes External Source Article"
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#0B5A4D]"
                            >
                              <Link2 className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right Category Chevron Circle */}
                      <div className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${surface.arrow}`}>
                        <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
                      </div>
                    </article>
                  );
                })}

                {latestHubArticles.length === 0 && (
                  <div className="col-span-full bg-gradient-to-br from-[#EAF8F2] to-[#FDF4DE] rounded-[18px] p-6 text-center border border-[#BEE0D3] text-sm text-[#355A52]">
                    No articles match “{searchQuery}”.
                  </div>
                )}
              </div>
            </section>

            {/* 4. BOTTOM QUICK STUDY BANNER CARD */}
            <section className="pt-1">
              <div
                onClick={() => setActiveSection('facts')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveSection('facts');
                  }
                }}
                className="relative rounded-[20px] px-3.5 py-3 sm:px-5 sm:py-4 bg-gradient-to-r from-[#D9F3E7] via-[#EEF7E2] to-[#FCEEC8] border border-[#AAD7C1] shadow-[0_6px_18px_rgba(18,62,48,0.09)] hover:shadow-[0_10px_24px_rgba(18,62,48,0.15)] transition-all flex items-center justify-between gap-2.5 sm:gap-4 cursor-pointer group overflow-hidden"
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  {/* Dark Emerald Circular Book Icon */}
                  <div className="h-11 w-11 sm:h-13 sm:w-13 rounded-full bg-gradient-to-br from-[#074F42] to-[#0D6E5C] text-[#FBF2DA] flex items-center justify-center shrink-0 shadow-sm">
                    <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-[17px] sm:text-[21px] leading-tight">
                      Quick Study
                    </h3>
                    <p className="text-[10.5px] sm:text-[12.5px] text-[#225449] font-medium mt-0.5 truncate">
                      Key points <span className="mx-1 text-[#B98934]">•</span> Important facts{' '}
                      <span className="mx-1 text-[#B98934]">•</span> Exam oriented
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <QuickStudyBooksIllustration />
                  <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-[#FBF4DE] group-hover:bg-[#094D40] text-[#094D40] group-hover:text-white border border-[#DEC993] shadow-xs flex items-center justify-center transition-colors">
                    <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== ARTICLES SUB-VIEW ==================== */}
        {activeSection === 'articles' && (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            {/* Compact Category Filter Bar + Saved Only Toggle */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar flex-1">
                {articleCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setArticleCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                      articleCategoryFilter === cat
                        ? 'bg-[#08463B] text-[#FAF1D4] border-[#08463B]'
                        : 'bg-white text-[#235047] border-[#E4D9C2] hover:bg-[#F6EFE0]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setArticleBookmarkedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  articleBookmarkedOnly
                    ? 'bg-[#08463B] text-[#FAF1D4] border-[#08463B]'
                    : 'bg-white text-[#08463B] border-[#DDD2BC] hover:bg-[#F5EEDB]'
                }`}
              >
                <Bookmark className="w-3 h-3" />
                Saved
              </button>
            </div>

            {/* Article cards */}
            <div className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4' : 'space-y-2'}>
              {filteredArticles.map((article) => {
                const saved = isBookmarked(bookmarks, 'current_affairs', article.id);
                const thumbSrc =
                  article.imageUrl ||
                  getCuratedCurrentAffairsImage({
                    title: article.title,
                    category: article.category,
                    content: article.content,
                  });
                const surface = getCategoryCardSurface(article.category);
                return (
                  <article
                    key={article.id}
                    onClick={() => setSelectedArticle(article)}
                    className={`rounded-2xl ${isDesktopMode ? 'p-3.5' : 'p-2.5'} border shadow-[0_3px_12px_rgba(24,42,34,0.06)] hover:shadow-[0_8px_20px_rgba(7,64,54,0.12)] transition-all flex items-center gap-3 cursor-pointer group ${surface.card}`}
                  >
                    <div className={`${isDesktopMode ? 'w-[104px] h-[74px] sm:w-[120px] sm:h-[84px]' : 'w-[82px] h-[58px] sm:w-[108px] sm:h-[72px]'} rounded-xl overflow-hidden shrink-0 bg-[#D7EDE6] border border-white/60`}>
                      <img
                        src={thumbSrc}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-[12.5px] sm:text-[14px] leading-snug line-clamp-2 group-hover:text-[#0E5C4E]">
                        {article.title}
                      </h3>
                      {article.summary && (
                        <p className="text-[11px] sm:text-[11.5px] text-[#3E5852] leading-snug line-clamp-2 mt-0.5">
                          {article.summary}
                        </p>
                      )}
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-[10.5px] text-[#5B6E68]">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getCategoryBadgeStyle(article.category)}`}>
                          {article.category || 'National'}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md font-semibold tabular-nums ${surface.dateBadge}`}>
                          <Calendar className="w-3 h-3" />
                          {formatEditorialDate(article.publishedDate)}
                        </span>
                        {article.sourceUrl && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[#0C5A4C]">
                            <Link2 className="w-3 h-3" />
                            {article.sourceName || 'Source'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmarkItem(article, e)}
                        aria-label={saved ? 'Remove bookmark' : 'Bookmark article'}
                        className={`h-7 w-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                          saved
                            ? 'bg-[#08463B] text-[#F5D67B]'
                            : 'bg-white/75 text-[#5B6E68] hover:bg-white'
                        }`}
                      >
                        {saved ? (
                          <BookmarkCheck className="w-3.5 h-3.5" />
                        ) : (
                          <Bookmark className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <div className={`h-6.5 w-6.5 rounded-full flex items-center justify-center transition-colors ${surface.arrow}`}>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </article>
                );
              })}

              {filteredArticles.length === 0 && (
                <div className="col-span-full bg-gradient-to-br from-[#EAF8F2] to-[#FDF4DE] rounded-2xl p-6 text-center border border-[#BEE0D3]">
                  <Newspaper className="w-7 h-7 text-[#6A9E8D] mx-auto mb-1.5" />
                  <p className="font-bold text-[#073E35] text-xs sm:text-sm">No matching articles found</p>
                  <p className="text-[11px] text-[#5B6E68] mt-0.5">
                    Try clearing your filters or check back for newly published articles.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== IMPORTANT FACTS / QUICK STUDY SUB-VIEW ==================== */}
        {activeSection === 'facts' && (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            {/* Category filter chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {factCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFactCategoryFilter(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    factCategoryFilter === cat
                      ? 'bg-gradient-to-r from-[#C67D15] to-[#D97706] text-white border-[#B9781A] shadow-xs'
                      : 'bg-[#FFF8E6] text-[#534427] border-[#E7DABF] hover:bg-[#FCEEC8]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Facts List */}
            <div className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-start' : 'space-y-2'}>
              {filteredFacts.map((fact) => (
                <div
                  key={fact.id}
                  className="bg-gradient-to-br from-[#FFF9E6] via-[#FDF4DC] to-[#FFECC7] rounded-2xl p-3 sm:p-3.5 border border-[#E7C986] shadow-[0_3px_12px_rgba(145,98,24,0.08)] space-y-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-[#667872] mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getCategoryBadgeStyle(fact.category)}`}>
                        {fact.category || 'General'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FBEAC0] text-[#7A4B08] font-semibold tabular-nums">
                        <Calendar className="w-3 h-3" />
                        {formatEditorialDate(fact.publishedDate)}
                      </span>
                      {fact.examFocus && (
                        <span className="px-2 py-0.5 rounded-md bg-[#E8F6EE] text-[#0E5B45] border border-[#BDE2CE] font-bold">
                          {fact.examFocus}
                        </span>
                      )}
                    </div>
                    <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-[13.5px] sm:text-[14.5px] leading-snug">
                      {fact.title}
                    </h3>
                  </div>

                  {/* Bullet points */}
                  <ul className="space-y-1.5">
                    {(fact.points || []).map((point, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-[12px] sm:text-[13px] text-[#233A35] leading-snug"
                      >
                        <span className="mt-0.5 h-4.5 w-4.5 rounded-full bg-gradient-to-br from-[#F5C76B] to-[#D99021] text-white text-[9.5px] font-extrabold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                          {idx + 1}
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Optional External Link CTA */}
                  {fact.sourceUrl && (
                    <div className="pt-2 border-t border-[#E8D29B] flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] text-[#5B6E68] font-medium inline-flex items-center gap-1">
                        <Globe className="w-3 h-3 text-[#0D5B4D]" />
                        {fact.sourceName || 'External Reference'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedFactLink(fact)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#08463B] hover:bg-[#0B5D4F] text-[#FAF1D4] text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        Read Source
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {filteredFacts.length === 0 && (
                <div className="col-span-full bg-gradient-to-br from-[#FFF9E6] to-[#FFECC7] rounded-2xl p-6 text-center border border-[#E7C986]">
                  <Lightbulb className="w-7 h-7 text-[#D59B38] mx-auto mb-1.5" />
                  <p className="font-bold text-[#073E35] text-xs sm:text-sm">No matching facts found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== PRACTICE MCQS (MONTHLY JSON) SUB-VIEW ==================== */}
        {activeSection === 'mcqs' && (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            {/* Month Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {mcqMonths.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMcqMonthFilter(m)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    mcqMonthFilter === m
                      ? 'bg-gradient-to-r from-[#5B41C7] to-[#4330A8] text-white border-[#4B3BA9] shadow-xs'
                      : 'bg-[#F3F0FF] text-[#3F3675] border-[#CFC6F7] hover:bg-[#E7E1FF]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* MCQ Pack Cards */}
            <div className={isDesktopMode ? 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3.5' : 'space-y-2'}>
              {filteredMcqPacks.map((pack) => {
                const savedScore = mcqScores[pack.id];
                const pct = savedScore
                  ? Math.round((savedScore.score / Math.max(1, savedScore.total)) * 100)
                  : null;
                return (
                  <div
                    key={pack.id}
                    className="bg-gradient-to-br from-[#F3EFFF] via-[#EEF2FF] to-[#E5EBFF] rounded-2xl p-3 sm:p-3.5 border border-[#C6BCF6] shadow-[0_3px_12px_rgba(75,59,169,0.08)] hover:shadow-[0_8px_20px_rgba(75,59,169,0.14)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] text-[#546761] tabular-nums">
                        <span className="px-2 py-0.5 rounded-full bg-[#E1DAFF] text-[#412FA0] font-bold">
                          {pack.month} {pack.year}
                        </span>
                        <span className="font-bold text-[#374151]">
                          {pack.questions.length} MCQs
                        </span>
                        {pack.category && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getCategoryBadgeStyle(pack.category)}`}>
                            {pack.category}
                          </span>
                        )}
                        {pct !== null && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#FEF0C7] text-[#9A5B0B] font-bold">
                            <Award className="w-3 h-3" />
                            {savedScore.score}/{savedScore.total} ({pct}%)
                          </span>
                        )}
                      </div>
                      <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[#1F1A4B] text-[13.5px] sm:text-[14.5px] leading-snug">
                        {pack.title}
                      </h3>
                      {pack.description && (
                        <p className="text-[11px] sm:text-[11.5px] text-[#4C5270] leading-snug line-clamp-2">
                          {pack.description}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveMcqPack(pack)}
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5B41C7] to-[#4330A8] hover:brightness-105 text-white text-[11.5px] sm:text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-white" />
                      {savedScore ? 'Practice Again' : 'Start Practice'}
                    </button>
                  </div>
                );
              })}

              {filteredMcqPacks.length === 0 && (
                <div className="col-span-full bg-gradient-to-br from-[#F3EFFF] to-[#E5EBFF] rounded-2xl p-6 text-center border border-[#C6BCF6]">
                  <Target className="w-7 h-7 text-[#7C6ED1] mx-auto mb-1.5" />
                  <p className="font-bold text-[#1F1A4B] text-xs sm:text-sm">No matching MCQ sets found</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== MONTHLY PDF MAGAZINES SUB-VIEW ==================== */}
        {activeSection === 'pdfs' && (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            {pdfYears.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {pdfYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setPdfYearFilter(yr)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                      pdfYearFilter === yr
                        ? 'bg-gradient-to-r from-[#DC3B4C] to-[#B02333] text-white border-[#C94444] shadow-xs'
                        : 'bg-[#FFF0F2] text-[#6D2A2A] border-[#F2C4C9] hover:bg-[#FFE0E4]'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            )}

            <div className={isDesktopMode ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-2.5'}>
              {filteredMagazines.map((mag) => (
                <div
                  key={mag.id}
                  onClick={() => handleOpenMagazinePdf(mag)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenMagazinePdf(mag);
                    }
                  }}
                  className="bg-gradient-to-b from-[#FFF3F5] to-[#FFE7EB] rounded-2xl overflow-hidden border border-[#EFC2C9] shadow-[0_3px_12px_rgba(160,48,48,0.08)] hover:shadow-[0_10px_22px_rgba(7,64,54,0.13)] transition-all cursor-pointer group flex flex-col"
                >
                  {/* Compact Magazine Mini Poster Header */}
                  <div className="relative h-24 sm:h-26 bg-gradient-to-br from-[#05443C] via-[#0B5D59] to-[#13547A] p-3 flex flex-col justify-between overflow-hidden">
                    {mag.coverImageUrl && (
                      <>
                        <img
                          src={mag.coverImageUrl}
                          alt={mag.title}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#05352F]/95 via-[#07463F]/60 to-transparent" />
                      </>
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-bold text-[#F3D88B] uppercase tracking-wider">
                        {mag.editionBadge || 'Monthly Edition'}
                      </span>
                      {mag.isFeaturedPoster && (
                        <span className="inline-flex items-center gap-1 text-[#FDE68A] font-semibold">
                          <Star className="w-3 h-3 fill-[#FDE68A]" /> Featured
                        </span>
                      )}
                    </div>
                    <div className="relative z-10">
                      <h3 className="font-['Merriweather',Georgia,serif] font-bold text-white text-[14.5px] sm:text-[15.5px] leading-tight drop-shadow-xs truncate">
                        {mag.title || `${mag.month} ${mag.year}`}
                      </h3>
                      <p className="text-[10.5px] text-[#D7F0E8] truncate mt-0.5">
                        {mag.subtitle || `${mag.month} ${mag.year} Edition`}
                      </p>
                    </div>
                  </div>

                  {/* Compact Card Footer */}
                  <div className="px-3 py-2 flex items-center justify-between gap-2 bg-gradient-to-r from-[#FFF4F6] to-[#FFEBEF]">
                    <div className="text-[10.5px] text-[#5B6E68] font-medium flex items-center gap-1.5 tabular-nums">
                      <Calendar className="w-3 h-3 text-[#C94444] shrink-0" />
                      <span>
                        {mag.month} {mag.year}
                      </span>
                      {mag.fileSizeBytes ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#B92E2E]">
                            {formatBytes(mag.fileSizeBytes)}
                          </span>
                        </>
                      ) : null}
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#DC3B4C] to-[#B02333] group-hover:brightness-105 text-white text-[11px] font-bold transition-colors whitespace-nowrap">
                      Read PDF
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              ))}

              {/* Instant Ready Edition Fallback when Admin has not uploaded a PDF yet */}
              {adminMagazines.length === 0 && (
                <div
                  onClick={() => handleOpenMagazinePdf(null)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleOpenMagazinePdf(null);
                    }
                  }}
                  className="col-span-full bg-gradient-to-r from-[#FFF3F5] via-[#FFF9F2] to-[#FFE9ED] rounded-2xl overflow-hidden border border-[#EFC2C9] shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col sm:flex-row"
                >
                  <div className="sm:w-44 bg-gradient-to-br from-[#05443C] via-[#0B5D59] to-[#13547A] p-3 flex flex-col justify-between text-white shrink-0">
                    <span className="inline-flex items-center gap-1 text-[#F3D88B] text-[10px] font-bold uppercase tracking-wider">
                      <Crown className="w-3 h-3" /> Monthly Edition
                    </span>
                    <div className="mt-2">
                      <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[15px] sm:text-base leading-tight">
                        November 2026
                      </h3>
                      <p className="text-[10.5px] text-[#D7F0E8] mt-0.5">
                        Monthly Magazine PDF
                      </p>
                    </div>
                  </div>
                  <div className="flex-1 p-3 flex flex-col justify-between gap-2">
                    <div>
                      <h4 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-[13.5px] sm:text-[14.5px] leading-snug">
                        November 2026 Current Affairs Digest
                      </h4>
                      <p className="text-[11px] sm:text-[11.5px] text-[#546761] mt-0.5 leading-snug">
                        Opens directly in the in-app PDF reader with zoom, page jump, rotation, and night mode.
                      </p>
                    </div>
                    <div className="flex justify-end">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#DC3B4C] to-[#B02333] group-hover:brightness-105 text-white text-[11px] font-bold transition-colors whitespace-nowrap">
                        <FileText className="w-3 h-3" />
                        Open PDF Reader
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
      </div>

      {/* ==================== IN-APP ARTICLE & EXTERNAL LINK READER MODAL ==================== */}
      {selectedArticle &&
        createPortal(
          <div
            className={`fixed inset-y-0 right-0 bg-[#06241F]/65 backdrop-blur-xs flex items-center justify-center ${
              isDesktopMode ? 'left-0 lg:left-64 xl:left-[264px] z-[42] p-0 sm:p-4 lg:p-5' : 'left-0 z-[95] p-0 sm:p-4'
            }`}
          >
            <div
              className={`bg-gradient-to-br from-[#FAF6EA] via-[#F4FAF6] to-[#EFF5FE] w-full h-full flex flex-col overflow-hidden border border-[#BFE2D8] shadow-2xl ${
                isDesktopMode
                  ? 'max-w-full sm:h-[94vh] sm:rounded-3xl'
                  : 'sm:h-auto sm:max-h-[92vh] sm:max-w-4xl lg:max-w-5xl sm:rounded-3xl'
              }`}
            >
              {/* Reader Sticky Top Bar */}
              <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-gradient-to-r from-[#05443C] via-[#0B5D59] to-[#13547A] text-white shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer transition-colors shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>
                  {isDesktopMode && (
                    <span className="text-xs font-bold text-emerald-100 truncate hidden sm:inline">
                      {selectedArticle.category || 'National'} · {selectedArticle.title}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <McqFontControls variant="compact" />
                  <button
                    type="button"
                    onClick={() => handleToggleBookmarkItem(selectedArticle)}
                    className={`p-2 rounded-full transition-colors cursor-pointer ${
                      isBookmarked(bookmarks, 'current_affairs', selectedArticle.id)
                        ? 'bg-[#F0CF7A] text-[#073E35]'
                        : 'bg-white/15 hover:bg-white/25 text-white'
                    }`}
                    title="Bookmark article"
                  >
                    {isBookmarked(bookmarks, 'current_affairs', selectedArticle.id) ? (
                      <BookmarkCheck className="w-4 h-4" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* 2-Column Wide Reader in Desktop Mode (Left Article Side Nav + Wide Reading Canvas) */}
              <div className={`flex-1 flex min-h-0 overflow-hidden ${isDesktopMode ? 'flex-row' : 'flex-col'}`}>
                {isDesktopMode && (
                  <aside className="hidden lg:flex flex-col w-72 xl:w-80 shrink-0 border-r border-[#E5D8BC] bg-gradient-to-b from-[#FAF3E1] to-[#F5EFE2] overflow-y-auto p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between px-1 pb-2 border-b border-[#E5D8BC]">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#074036]">
                        Articles Navigation ({filteredArticles.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedArticle(null);
                          setActiveSection('articles');
                        }}
                        className="text-[10px] font-extrabold text-[#0B5A4D] hover:underline cursor-pointer"
                      >
                        Grid View
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {filteredArticles.map((art, aIdx) => {
                        const isSelected = art.id === selectedArticle.id;
                        return (
                          <button
                            key={art.id}
                            type="button"
                            onClick={() => setSelectedArticle(art)}
                            className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer space-y-1 ${
                              isSelected
                                ? 'bg-gradient-to-r from-[#07463F] to-[#0D6256] text-white border-transparent shadow-sm'
                                : 'bg-white/90 hover:bg-white border-[#E5D8BC] text-[#073E35]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold">
                              <span className={isSelected ? 'text-[#F3D88B]' : 'text-[#116343]'}>
                                #{aIdx + 1} · {art.category || 'National'}
                              </span>
                              <span className={`tabular-nums ${isSelected ? 'text-white/80' : 'text-[#5B6E68]'}`}>
                                {formatEditorialDate(art.publishedDate)}
                              </span>
                            </div>
                            <p className="text-xs font-extrabold leading-snug line-clamp-2">
                              {art.title}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </aside>
                )}

              {/* Scrollable Article Content */}
              <div className={`flex-1 overflow-y-auto ${isDesktopMode ? 'p-5 sm:p-7 lg:p-8' : 'p-3.5 sm:p-5'} space-y-4`}>
                {/* Cover Image */}
                {(selectedArticle.imageUrl || externalPreview.image) && (
                  <div className={`rounded-2xl overflow-hidden ${isDesktopMode ? 'max-h-72' : 'max-h-52'} bg-[#E9F0EC] border border-[#E6DBC4]`}>
                    <img
                      src={selectedArticle.imageUrl || externalPreview.image}
                      alt={selectedArticle.title}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full ${isDesktopMode ? 'max-h-72' : 'max-h-52'} object-cover`}
                    />
                  </div>
                )}

                {/* Meta & Headline */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[#5B6E68]">
                    <span className="font-bold text-[#116343]">
                      {selectedArticle.category || 'National'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {formatEditorialDate(selectedArticle.publishedDate)}
                    </span>
                    {selectedArticle.sourceName && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#0B5A4D]">
                          {selectedArticle.sourceName}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="font-['Merriweather',Georgia,serif] font-black text-[#073E35] text-base sm:text-xl leading-snug">
                    {selectedArticle.title}
                  </h2>

                  {selectedArticle.summary && (
                    <p
                      className="text-xs sm:text-[13.5px] text-[#36524C] font-medium leading-relaxed bg-[#F4EFE2] border border-[#E6DAC0] px-3.5 py-2.5 rounded-xl"
                      style={scaledTextStyle}
                    >
                      {selectedArticle.summary}
                    </p>
                  )}
                </div>

                {/* Exam Relevance Box */}
                {selectedArticle.examRelevance && (
                  <div className="rounded-xl bg-[#ECF7F1] border border-[#C5E5D5] p-3 flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#0D6250] shrink-0 mt-0.5" />
                    <div className="text-[11.5px] sm:text-[12.5px] text-[#144B3E] leading-snug">
                      <span className="font-extrabold uppercase tracking-wide text-[10px] block mb-0.5">
                        Exam Relevance
                      </span>
                      {selectedArticle.examRelevance}
                    </div>
                  </div>
                )}

                {/* Key Revision Facts */}
                {selectedArticle.keyFacts && selectedArticle.keyFacts.length > 0 && (
                  <div className="rounded-xl bg-[#FFFBF0] border border-[#EEDBB3] p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#9A5E14]">
                      <Lightbulb className="w-3.5 h-3.5" />
                      Key Revision Points
                    </div>
                    <ul className="space-y-1">
                      {selectedArticle.keyFacts.map((kf, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-[12px] sm:text-[13px] text-[#2C3E38] leading-snug"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#C68522] shrink-0 mt-0.5" />
                          <span>{kf}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Main Article Body */}
                {selectedArticle.content && (
                  <div
                    className="space-y-2.5 text-[#1D3530] leading-relaxed text-[13px] sm:text-[14.5px] whitespace-pre-line"
                    style={scaledTextStyle}
                  >
                    <MathText text={selectedArticle.content} />
                  </div>
                )}

                {/* External Linked Article Section (opens directly inside the app!) */}
                {selectedArticle.sourceUrl && (
                  <div className="rounded-2xl border border-[#D4E2DC] bg-white overflow-hidden shadow-xs">
                    <div className="px-4 py-3 bg-[#EFF6F3] border-b border-[#D9E7E1] flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <Globe className="w-4 h-4 text-[#0A5A4B] shrink-0" />
                        <span className="text-xs font-extrabold text-[#073E35] truncate">
                          Linked External Article{' '}
                          {externalPreview.siteName ? `(${externalPreview.siteName})` : ''}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setExternalViewMode('reader')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                            externalViewMode === 'reader'
                              ? 'bg-[#08463B] text-white'
                              : 'bg-white text-[#235047] border border-[#D4E2DC]'
                          }`}
                        >
                          Clean Reader
                        </button>
                        <button
                          type="button"
                          onClick={() => setExternalViewMode('iframe')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                            externalViewMode === 'iframe'
                              ? 'bg-[#08463B] text-white'
                              : 'bg-white text-[#235047] border border-[#D4E2DC]'
                          }`}
                        >
                          Live Web View
                        </button>
                        <a
                          href={selectedArticle.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#D4E2DC] text-[11px] font-bold text-[#0A5A4B] hover:bg-[#E7F2ED]"
                        >
                          Source
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {externalViewMode === 'reader' ? (
                      <div className="p-4 space-y-3">
                        {externalPreview.loading && (
                          <div className="flex items-center gap-2 text-xs text-[#4C6660] py-4 justify-center">
                            <Loader2 className="w-4 h-4 animate-spin text-[#0B5A4D]" />
                            Loading article content inside app...
                          </div>
                        )}
                        {!externalPreview.loading && externalPreview.error && (
                          <div className="text-xs text-[#6B5035] bg-[#FFF8EB] p-3.5 rounded-xl border border-[#F0DCBA] space-y-2">
                            <p>{externalPreview.error}</p>
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setExternalViewMode('iframe')}
                                className="px-3 py-1.5 rounded-lg bg-[#08463B] text-white font-bold cursor-pointer"
                              >
                                Try Live Web View
                              </button>
                              <a
                                href={selectedArticle.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D4C09B] font-bold text-[#073E35]"
                              >
                                Open Original Site <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        )}
                        {!externalPreview.loading && !externalPreview.error && (
                          <div className="space-y-3">
                            {externalPreview.title &&
                              externalPreview.title !== selectedArticle.title && (
                                <h4 className="font-['Merriweather',Georgia,serif] font-bold text-base text-[#073E35]">
                                  {externalPreview.title}
                                </h4>
                              )}
                            {externalPreview.paragraphs && externalPreview.paragraphs.length > 0 ? (
                              externalPreview.paragraphs.map((para, i) => (
                                <p
                                  key={i}
                                  className="text-xs sm:text-sm text-[#243B35] leading-relaxed"
                                  style={scaledTextStyle}
                                >
                                  {para}
                                </p>
                              ))
                            ) : externalPreview.description ? (
                              <p className="text-xs sm:text-sm text-[#243B35] leading-relaxed">
                                {externalPreview.description}
                              </p>
                            ) : (
                              <p className="text-xs text-[#546761]">
                                Switch to <strong>Live Web View</strong> or open the original link above to read the full external page.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="relative h-[55vh] bg-white">
                        <iframe
                          src={selectedArticle.sourceUrl}
                          title={selectedArticle.title}
                          className="w-full h-full border-0"
                          sandbox="allow-scripts allow-same-origin allow-popups"
                        />
                        <div className="px-3 py-2 bg-[#F8F6F0] border-t border-[#E6DFCE] text-[11px] text-[#5B6E68] flex items-center justify-between gap-2">
                          <span>Some news publishers block embedded frames.</span>
                          <a
                            href={selectedArticle.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-[#08463B] underline inline-flex items-center gap-1"
                          >
                            Open directly <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ==================== IN-APP EXTERNAL FACT SOURCE READER MODAL ==================== */}
      {selectedFactLink &&
        createPortal(
          <div
            className={`fixed inset-y-0 right-0 bg-[#06241F]/65 backdrop-blur-xs flex items-center justify-center ${
              isDesktopMode ? 'left-0 lg:left-64 xl:left-[264px] z-[42] p-0 sm:p-4 lg:p-5' : 'left-0 z-[95] p-0 sm:p-4'
            }`}
          >
            <div
              className={`bg-[#FDFBF5] w-full h-full flex flex-col overflow-hidden border border-[#E5D8BC] shadow-2xl ${
                isDesktopMode
                  ? 'max-w-full sm:h-[92vh] sm:rounded-3xl'
                  : 'sm:h-auto sm:max-h-[90vh] sm:max-w-4xl lg:max-w-5xl sm:rounded-3xl'
              }`}
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3 bg-[#074036] text-white shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedFactLink(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Facts
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExternalViewMode('reader')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      externalViewMode === 'reader'
                        ? 'bg-[#F0CF7A] text-[#073E35]'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    Clean Reader
                  </button>
                  <button
                    type="button"
                    onClick={() => setExternalViewMode('iframe')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      externalViewMode === 'iframe'
                        ? 'bg-[#F0CF7A] text-[#073E35]'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    Web View
                  </button>
                  {selectedFactLink.sourceUrl && (
                    <a
                      href={selectedFactLink.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold"
                    >
                      Source <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                <h3 className="font-['Merriweather',Georgia,serif] font-bold text-[#073E35] text-lg sm:text-xl">
                  {selectedFactLink.title}
                </h3>

                {externalViewMode === 'reader' ? (
                  <div className="space-y-3">
                    {externalPreview.loading && (
                      <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#4C6660]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#0B5A4D]" />
                        Loading linked article inside app...
                      </div>
                    )}
                    {!externalPreview.loading && externalPreview.error && (
                      <div className="p-4 rounded-xl bg-[#FFF8EB] border border-[#EEDBB3] text-xs text-[#6B5035] space-y-2">
                        <p>{externalPreview.error}</p>
                        {selectedFactLink.sourceUrl && (
                          <a
                            href={selectedFactLink.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#08463B] underline"
                          >
                            Open External Link <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                    {!externalPreview.loading && !externalPreview.error && (
                      <div className="space-y-3">
                        {externalPreview.paragraphs && externalPreview.paragraphs.length > 0 ? (
                          externalPreview.paragraphs.map((p, i) => (
                            <p
                              key={i}
                              className="text-sm text-[#243B35] leading-relaxed"
                            >
                              {p}
                            </p>
                          ))
                        ) : (
                          <p className="text-sm text-[#4C6660]">
                            {externalPreview.description ||
                              'Switch to Web View to browse this linked resource directly.'}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  selectedFactLink.sourceUrl && (
                    <div className="h-[65vh] rounded-xl overflow-hidden border border-[#E5D8BC] bg-white">
                      <iframe
                        src={selectedFactLink.sourceUrl}
                        title={selectedFactLink.title}
                        className="w-full h-full border-0"
                        sandbox="allow-scripts allow-same-origin allow-popups"
                      />
                    </div>
                  )
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ==================== IN-APP PDF MAGAZINE VIEWER (WITH ZOOM & ALL TOOLS) ==================== */}
      <InAppPdfViewer
        isOpen={Boolean(activePdf)}
        onClose={() => setActivePdf(null)}
        title={activePdf?.title || 'Monthly Current Affairs Magazine'}
        subtitle={activePdf?.subtitle}
        pdfUrl={activePdf?.pdfUrl}
        pdfData={activePdf?.pdfData}
        fileName={activePdf?.fileName}
      />

      {/* ==================== INTERACTIVE MONTHLY JSON MCQ RUNNER ==================== */}
      {activeMcqPack && (
        <CurrentAffairsMcqRunner
          pack={activeMcqPack}
          activeApp={activeApp}
          selectedLanguage={selectedLanguage}
          onLanguageChange={onLanguageChange}
          onOpenPracticeAppearance={onOpenPracticeAppearance}
          onClose={() => setActiveMcqPack(null)}
          onComplete={(packId, score, total) => {
            setMcqScores((prev) => ({ ...prev, [packId]: { score, total } }));
          }}
        />
      )}
    </div>
  );
}
