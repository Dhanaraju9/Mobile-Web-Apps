import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Mail, 
  HelpCircle, 
  ShieldCheck, 
  ChevronRight, 
  ChevronDown,
  Copy, 
  Check,
  Clock,
  Sparkles,
  Search,
  Send,
  MessageSquare,
  CheckCircle2,
  BookOpen,
  CreditCard,
  UserCheck,
  Wrench
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface SupportConfig {
  whatsappCountryCode: string;
  whatsappPhoneNumber: string;
  supportEmail: string;
  telegramUsername: string;
  supportTitle: string;
  supportDescription: string;
  supportAnnouncement: string;
  whatsappEnabled: boolean;
  emailEnabled: boolean;
  telegramEnabled: boolean;
  updatedAt?: number;
}

export const DEFAULT_SUPPORT_CONFIG: SupportConfig = {
  whatsappCountryCode: '91',
  whatsappPhoneNumber: '9493512768',
  supportEmail: 'Sobhadhanaraju1@gmail.com',
  telegramUsername: 'DHANARAJU0',
  supportTitle: 'Concierge Support & Help Center',
  supportDescription: 'We are dedicated to your exam success. Connect directly with our support team for assistance with your account, subscriptions, payments, or study content.',
  supportAnnouncement: 'Priority Aspirant Support • Prompt & Personal Assistance',
  whatsappEnabled: true,
  emailEnabled: true,
  telegramEnabled: true,
};

export const SUPPORT_CATEGORIES = [
  'Login & Account Access',
  'Subscription & Premium Access',
  'Payment & Billing Queries',
  'MCQ Content & Explanations',
  'Mock Tests & Analytics',
  'Account & Profile Settings',
  'Technical Assistance',
  'General Inquiry'
];

export const HELP_CENTER_FAQS = [
  {
    category: 'Subscriptions & Payments',
    question: 'My payment was deducted, when will my Premium Plan activate?',
    answer: 'Premium plans activate automatically within seconds of Razorpay verification. If your bank or UPI app shows a debit but the plan is not yet reflected, please refresh the app once or share your Transaction / UTR ID with us on WhatsApp or Email for priority activation.'
  },
  {
    category: 'MCQ Practice & Syllabus',
    question: 'How do I attempt mock tests and practice questions?',
    answer: 'Navigate to the Home screen and choose your target subject or paper. You can start topic-wise practice to solve questions with immediate explanations, or enter the Mock Test Center for full-length timed tests.'
  },
  {
    category: 'Mock Tests & Analytics',
    question: 'How does the Mock Test scoring and negative marking work?',
    answer: 'Full-length and custom mock tests follow official competitive exam marking rules (+1 mark for correct answers, -1/3rd negative deduction for incorrect responses, zero penalty for unattempted questions). Topic-wise practice sets allow penalty-free learning with instant explanations.'
  },
  {
    category: 'MCQ Content & Explanations',
    question: 'How do I report an error in a question or explanation?',
    answer: 'Select "MCQ Content & Explanations" in the Write to Us section, mention the subject, topic, and question details, and click "Send Email" or "Chat on WhatsApp". Our academic review panel verifies and updates flagged questions promptly.'
  },
  {
    category: 'Current Affairs',
    question: 'Is current affairs updated regularly?',
    answer: 'Yes. The Current Affairs Center is updated with national events, state-specific updates, government schemes, economic indicators, and monthly revision capsules.'
  },
  {
    category: 'Bookmarks & Revision',
    question: 'How do I save questions for revision and bookmarks?',
    answer: 'Click the bookmark icon on any question card during practice or mock review. Access all saved questions in the Bookmarks section to filter by subject and re-test yourself.'
  },
  {
    category: 'Technical Assistance',
    question: 'Do I need an active internet connection to practice?',
    answer: 'Yes. An active internet connection ensures you always have real-time access to the latest question banks, official syllabus updates, live mock tests, and synced analytics across all your devices.'
  },
  {
    category: 'Account & Login',
    question: 'Why is my registered email address read-only in Profile?',
    answer: 'To protect your subscription security and prevent unauthorized account takeovers, verified login identifiers are locked against accidental edits. Contact our support team if you need an official credential update.'
  },
  {
    category: 'Display & Typography',
    question: 'Can I customize font sizes and themes for long reading sessions?',
    answer: 'Yes. Open Display & Typography from the navigation menu to adjust font families, reading text sizes, line spacing, and comfortable light themes tailored for extended exam preparation.'
  },
  {
    category: 'Contact & Support',
    question: 'How can I contact technical or billing support?',
    answer: 'You can reach our official support desk via WhatsApp, Email, or Telegram for fast assistance.'
  }
];

export function getStoredSupportConfig(): SupportConfig {
  try {
    const saved = localStorage.getItem('app_support_config_v2');
    if (saved) {
      return { ...DEFAULT_SUPPORT_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {}
  return DEFAULT_SUPPORT_CONFIG;
}

export function saveSupportConfig(config: SupportConfig) {
  try {
    const updated = { ...config, updatedAt: Date.now() };
    localStorage.setItem('app_support_config_v2', JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('support_config_updated', { detail: updated }));
  } catch (e) {}
}

/* Official WhatsApp Brand Icon */
export function WhatsAppBrandIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.031 2C6.508 2 2.023 6.485 2.023 12.008c0 1.766.461 3.49 1.337 5.012L2 22l5.122-1.343a9.967 9.967 0 0 0 4.909 1.293h.004c5.522 0 10.007-4.485 10.007-10.008C22.042 6.485 17.554 2 12.031 2zm5.828 14.132c-.246.693-1.432 1.326-1.996 1.411-.513.077-1.163.11-1.878-.117-.434-.138-.99-.322-1.703-.63-2.996-1.293-4.952-4.312-5.102-4.512-.15-.2-1.218-1.621-1.218-3.092 0-1.471.771-2.194 1.045-2.493.274-.3.598-.375.797-.375.199 0 .399.002.573.01.184.009.43-.07.673.514.249.599.847 2.069.921 2.219.075.15.125.324.025.524-.1.2-.15.324-.299.499-.15.175-.315.39-.449.524-.15.15-.305.312-.131.611.174.3.774 1.277 1.662 2.068 1.142 1.018 2.104 1.333 2.403 1.483.299.15.473.125.648-.075.174-.2.747-.873.946-1.172.2-.3.399-.25.673-.15.274.1 1.744.823 2.043.972.299.15.498.225.573.35.075.125.075.723-.171 1.416z" />
    </svg>
  );
}

/* Official Telegram Brand Icon */
export function TelegramBrandIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

interface SupportCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  appName?: string;
  initialTab?: 'contact' | 'faq' | 'inquiry';
  isDesktopMode?: boolean;
}

export default function SupportCenterModal({
  isOpen,
  onClose,
  appName = 'Exam Preparation Portal',
  initialTab = 'contact',
  isDesktopMode = false,
}: SupportCenterModalProps) {
  const [config, setConfig] = useState<SupportConfig>(getStoredSupportConfig);
  const [activeTab, setActiveTab] = useState<'contact' | 'faq' | 'inquiry'>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<string>(SUPPORT_CATEGORIES[0]);
  const [customMessage, setCustomMessage] = useState<string>('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [faqSearch, setFaqSearch] = useState<string>('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [inquirySubmitted, setInquirySubmitted] = useState<boolean>(false);

  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setConfig(customEvent.detail);
      }
    };
    window.addEventListener('support_config_updated', handleUpdate);
    return () => {
      window.removeEventListener('support_config_updated', handleUpdate);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setConfig(getStoredSupportConfig());
      setActiveTab(initialTab);
      setInquirySubmitted(false);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const cleanCountry = (config.whatsappCountryCode || '91').replace(/\D/g, '') || '91';
  const cleanPhone = (config.whatsappPhoneNumber || '9493512768').replace(/\D/g, '');
  const waNumber = `${cleanCountry}${cleanPhone}`;
  const formattedPhoneDisplay = `+${cleanCountry} ${cleanPhone}`;

  const waText = encodeURIComponent(
    `Hello Support Team,\n\nApp: ${appName}\nTopic: ${selectedCategory}\n\n${customMessage.trim() ? customMessage.trim() : 'I need assistance regarding the app.'}`
  );
  const waLink = `https://wa.me/${waNumber}?text=${waText}`;

  const emailSubject = encodeURIComponent(`Support Request: ${selectedCategory} — ${appName}`);
  const emailBody = encodeURIComponent(
    `Hello Support Team,\n\nApp Name: ${appName}\nCategory: ${selectedCategory}\n\nInquiry Details:\n${customMessage.trim() ? customMessage.trim() : 'Please share details of your question or issue here...'}\n\n---\nSent via ${appName} Support Center`
  );
  const emailLink = `mailto:${config.supportEmail}?subject=${emailSubject}&body=${emailBody}`;

  const cleanTelegram = (config.telegramUsername || 'DHANARAJU0').replace(/^@/, '').trim();
  const telegramLink = `https://t.me/${cleanTelegram}`;

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2200);
  };

  const filteredFaqs = HELP_CENTER_FAQS.filter(
    item =>
      !faqSearch.trim() ||
      item.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
      item.answer.toLowerCase().includes(faqSearch.toLowerCase()) ||
      item.category.toLowerCase().includes(faqSearch.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-y-0 right-0 h-[100dvh] bg-gradient-to-br from-[#DBF4ED] via-[#E4F0FF] to-[#EFE7FF] flex flex-col overflow-hidden font-sans ${
        isDesktopMode ? 'left-0 lg:left-64 xl:left-[264px] z-40' : 'left-0 z-50 w-screen'
      }`}
    >
      {/* COMPACT FULL-SCREEN TOP BAR */}
      <header className="shrink-0 bg-[#E6F6F2]/95 backdrop-blur-md border-b border-teal-200/80 px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        <div className={`${isDesktopMode ? 'w-full max-w-full' : 'max-w-5xl mx-auto'} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}>
          <div className="flex items-center justify-between gap-3">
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
                <h2 className="text-base sm:text-lg font-black tracking-tight text-[#2C2013] leading-tight truncate">
                  Help & Support Center
                </h2>
                <p className="text-[11px] text-[#7A6650] font-medium truncate">
                  {appName} · {config.supportAnnouncement || 'Priority Aspirant Support'}
                </p>
              </div>
            </div>
          </div>

          {/* Segmented View Switcher (Mobile/Tablet; Desktop uses side nav too) */}
          <div className={`inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3EBDC] border border-[#E4D3B2] w-full sm:w-auto shrink-0 ${isDesktopMode ? 'lg:hidden' : ''}`}>
            {[
              { id: 'contact' as const, label: 'Contact' },
              { id: 'faq' as const, label: 'Help & FAQs' },
              { id: 'inquiry' as const, label: 'Write to Us' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 sm:flex-initial px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-white text-[#2C2013] shadow-2xs'
                    : 'text-[#6E583F] hover:text-[#2C2013]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* FULL-SCREEN SCROLLABLE WORKSPACE */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 custom-scrollbar">
        <div className={`${isDesktopMode ? 'w-full max-w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'max-w-5xl mx-auto space-y-5'}`}>
          {isDesktopMode && (
            <aside className="hidden lg:flex flex-col lg:col-span-3 lg:sticky lg:top-0 rounded-2xl bg-gradient-to-b from-[#FFF3E0] via-[#F7ECFF] to-[#E3F8F1] border-2 border-teal-200/90 p-4 shadow-md space-y-4">
              <div className="rounded-xl bg-gradient-to-r from-[#0D9488] via-[#0284C7] to-[#4F46E5] p-3.5 text-white shadow-xs">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-200 shrink-0" />
                  <span className="text-xs font-black tracking-tight">Support Side Menu</span>
                </div>
                <p className="text-[10px] text-teal-50 mt-0.5">Direct channels, FAQs & inquiries</p>
              </div>

              <nav className="space-y-1.5">
                {[
                  {
                    id: 'contact' as const,
                    label: 'Contact Channels',
                    sub: 'WhatsApp, Email & Telegram',
                    icon: MessageSquare,
                    activeGradient: 'from-[#059669] to-[#0D9488] text-white border-transparent shadow-sm',
                    idleBox: 'from-[#DDF9EE] to-[#E3FBF8] text-teal-950 border-teal-200',
                  },
                  {
                    id: 'faq' as const,
                    label: 'Help & FAQs',
                    sub: `${HELP_CENTER_FAQS.length} quick answers`,
                    icon: BookOpen,
                    activeGradient: 'from-[#D97706] to-[#EA580C] text-white border-transparent shadow-sm',
                    idleBox: 'from-[#FEF3C7] to-[#FFEDD5] text-amber-950 border-amber-200',
                  },
                  {
                    id: 'inquiry' as const,
                    label: 'Write to Us',
                    sub: 'Custom support request',
                    icon: Send,
                    activeGradient: 'from-[#4F46E5] to-[#7C3AED] text-white border-transparent shadow-sm',
                    idleBox: 'from-[#E8ECFF] to-[#F1E8FF] text-indigo-950 border-indigo-200',
                  },
                ].map((nav) => {
                  const Icon = nav.icon;
                  const isActive = activeTab === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => setActiveTab(nav.id)}
                      className={`w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer bg-gradient-to-r ${
                        isActive ? nav.activeGradient : `${nav.idleBox} hover:brightness-97`
                      }`}
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-white/20 text-white' : 'bg-white/80 text-slate-800'}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold truncate">{nav.label}</div>
                        <div className={`text-[10px] font-medium truncate ${isActive ? 'text-white/85' : 'text-slate-600'}`}>
                          {nav.sub}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    </button>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-teal-200/80 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-teal-900/75 block px-1">
                  Quick Topic Select
                </span>
                <div className="space-y-1">
                  {SUPPORT_CATEGORIES.slice(0, 6).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        if (activeTab === 'faq') setActiveTab('inquiry');
                      }}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-left transition-colors border cursor-pointer truncate ${
                        selectedCategory === cat
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white/85 text-[#4F3F2E] border-[#E6DAC2] hover:bg-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}

          <div className={isDesktopMode ? 'lg:col-span-9 space-y-5 min-w-0' : 'space-y-5'}>
          {activeTab === 'contact' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Direct Official Channels */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold tracking-wide text-[#7A5A1E]">
                    Direct Official Channels
                  </h3>
                  <span className="text-[11px] text-[#7D6B57] font-medium flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#B8860B]" />
                    <span>Typical response 15–60 mins</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {/* Card 1: WhatsApp */}
                  {config.whatsappEnabled && (
                    <div className="bg-white rounded-xl p-4 border border-[#E6DAC2] hover:border-[#C59B27] flex flex-col justify-between gap-3.5 transition-colors">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-lg bg-[#F1FAF5] border border-[#C6E7D4] text-[#15803D] flex items-center justify-center shrink-0">
                              <WhatsAppBrandIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold text-[#2C2013] truncate">WhatsApp Support</h4>
                              <p className="text-[11px] text-[#6E5A48] truncate">Fast help for login & payments</p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#EAE0CC] text-xs font-semibold text-[#3A2B1C] font-mono tabular-nums">
                          <span className="truncate">{formattedPhoneDisplay}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(formattedPhoneDisplay, 'whatsapp')}
                            className="text-[#8C6D32] hover:text-[#15803D] cursor-pointer ml-2 shrink-0"
                            title="Copy contact"
                          >
                            {copiedField === 'whatsapp' ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-3 rounded-lg bg-[#167942] hover:bg-[#126436] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <WhatsAppBrandIcon className="w-3.5 h-3.5" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    </div>
                  )}

                  {/* Card 2: Email */}
                  {config.emailEnabled && (
                    <div className="bg-white rounded-xl p-4 border border-[#E6DAC2] hover:border-[#C59B27] flex flex-col justify-between gap-3.5 transition-colors">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#FDF6E7] border border-[#E5CA8F] text-[#9A6B13] flex items-center justify-center shrink-0">
                            <Mail className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-[#2C2013] truncate">Email Support</h4>
                            <p className="text-[11px] text-[#6E5A48] truncate">Account, syllabus & billing</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#EAE0CC] text-xs font-semibold text-[#3A2B1C] font-mono">
                          <span className="truncate" title={config.supportEmail}>{config.supportEmail}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(config.supportEmail, 'email')}
                            className="text-[#8C6D32] hover:text-[#9A6B13] cursor-pointer ml-2 shrink-0"
                            title="Copy email"
                          >
                            {copiedField === 'email' ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <a
                        href={emailLink}
                        className="w-full py-2 px-3 rounded-lg bg-[#9A6B13] hover:bg-[#82580E] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Send Email</span>
                      </a>
                    </div>
                  )}

                  {/* Card 3: Telegram */}
                  {config.telegramEnabled && (
                    <div className="bg-white rounded-xl p-4 border border-[#E6DAC2] hover:border-[#C59B27] flex flex-col justify-between gap-3.5 transition-colors">
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg bg-[#F1F8FD] border border-[#C5E0F5] text-[#0369A1] flex items-center justify-center shrink-0">
                            <TelegramBrandIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-[#2C2013] truncate">Telegram Support</h4>
                            <p className="text-[11px] text-[#6E5A48] truncate">Study updates & quick help</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#EAE0CC] text-xs font-semibold text-[#3A2B1C] font-mono">
                          <span className="truncate">@{cleanTelegram}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`@${cleanTelegram}`, 'telegram')}
                            className="text-[#8C6D32] hover:text-[#0369A1] cursor-pointer ml-2 shrink-0"
                            title="Copy username"
                          >
                            {copiedField === 'telegram' ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      <a
                        href={telegramLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2 px-3 rounded-lg bg-[#0369A1] hover:bg-[#025582] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <TelegramBrandIcon className="w-3.5 h-3.5" />
                        <span>Open Telegram</span>
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Pre-fill Message Composer */}
              <div className="bg-white rounded-xl p-4 sm:p-5 border border-[#E6DAC2] space-y-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h4 className="text-sm font-bold text-[#2C2013]">
                    Pre-fill Your Support Message
                  </h4>
                  <span className="text-[11px] text-[#7A6650] font-medium">
                    Choose a topic to auto-fill WhatsApp or Email
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {SUPPORT_CATEGORIES.map((cat) => {
                    const isSelected = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold text-left transition-colors border cursor-pointer truncate ${
                          isSelected
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-[#FAF7F2] text-[#4F3F2E] border-[#E6DAC2] hover:bg-[#F3EBDC]'
                        }`}
                        title={cat}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  rows={2}
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  placeholder="Mention your email address, question topic, or issue details..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E2D2B4] text-xs font-medium text-[#2C2013] placeholder:text-[#96836E] focus:outline-none focus:bg-white focus:border-[#9A6B13] resize-none"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1 border-t border-[#F0E6D2]">
                  <p className="text-[11px] text-[#6E5A48] font-medium flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#9A6B13] shrink-0" />
                    <span>Share your registered email for quick verification. Support will never ask for your password or PIN.</span>
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    {config.whatsappEnabled && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-lg bg-[#167942] hover:bg-[#126436] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <WhatsAppBrandIcon className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    {config.emailEnabled && (
                      <a
                        href={emailLink}
                        className="px-3.5 py-1.5 rounded-lg bg-[#9A6B13] hover:bg-[#82580E] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Email</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="relative">
                <Search className="w-4 h-4 text-[#8C6D32] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder="Search questions (e.g. login, payment, mock test, negative marking, font)..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E2D2B4] text-xs font-medium text-[#2C2013] placeholder:text-[#948069] focus:outline-none focus:border-[#9A6B13]"
                />
              </div>

              <div className="bg-white rounded-xl border border-[#E6DAC2] divide-y divide-[#F0E6D2] overflow-hidden">
                {filteredFaqs.map((faq, idx) => {
                  const isOpenFaq = openFaqIdx === idx;
                  return (
                    <div key={idx}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpenFaq ? null : idx)}
                        className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[10px] font-bold text-[#9A6B13] block">
                            {faq.category}
                          </span>
                          <h4 className="text-xs sm:text-sm font-bold text-[#2C2013]">
                            {faq.question}
                          </h4>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[#8C6D32] shrink-0 transition-transform duration-150 ${
                            isOpenFaq ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpenFaq && (
                        <div className="px-4 pb-3.5 pt-1 text-xs text-[#594736] font-normal leading-relaxed bg-[#FDFBF7]">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
                {filteredFaqs.length === 0 && (
                  <div className="p-6 text-center text-xs text-[#7A6650] font-medium">
                    No matching FAQs found. Switch to Contact or Write to Us for direct help.
                  </div>
                )}
              </div>

              <div className="bg-white border border-[#E6DAC2] rounded-xl px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-[#2C2013]">Still need help?</h4>
                  <p className="text-[11px] text-[#6E5A48] font-medium">
                    Reach our official support desk via WhatsApp, Email, or Telegram.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('contact')}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  View Contact Channels
                </button>
              </div>
            </div>
          )}

          {activeTab === 'inquiry' && (
            <div className="bg-white rounded-xl p-4 sm:p-6 border border-[#E6DAC2] space-y-4 animate-in fade-in duration-150">
              <div className="border-b border-[#F0E6D2] pb-3">
                <h3 className="text-sm sm:text-base font-bold text-[#2C2013]">
                  Submit a Support Request
                </h3>
                <p className="text-xs text-[#6E5A48] font-medium mt-0.5">
                  Select a category and describe your question or issue below.
                </p>
              </div>

              {inquirySubmitted ? (
                <div className="p-5 rounded-xl bg-[#F4FBF7] border border-[#C3E6D1] text-center space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E3F6EB] text-[#15803D] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-[#1E3A2B]">Support Request Ready</h4>
                    <p className="text-xs text-[#3B5E4B] font-medium max-w-md mx-auto">
                      Choose your preferred channel below to send your request directly to our team:
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {config.whatsappEnabled && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-[#167942] text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        <WhatsAppBrandIcon className="w-3.5 h-3.5" />
                        <span>Send via WhatsApp</span>
                      </a>
                    )}
                    {config.emailEnabled && (
                      <a
                        href={emailLink}
                        className="px-4 py-2 rounded-lg bg-[#9A6B13] text-white text-xs font-bold flex items-center gap-1.5"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Send via Email</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setInquirySubmitted(false)}
                      className="px-3.5 py-2 rounded-lg bg-[#FAF6EE] border border-[#E6DAC2] text-[#4A3A28] text-xs font-bold cursor-pointer"
                    >
                      Edit Request
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-[#4A3A28] block mb-2">
                      Request Category
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {SUPPORT_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold text-left border cursor-pointer truncate transition-colors ${
                            selectedCategory === cat
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-[#FAF7F2] text-[#4F3F2E] border-[#E6DAC2] hover:bg-[#F3EBDC]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-[#4A3A28] block mb-1.5">
                      Details / Issue Description
                    </label>
                    <textarea
                      rows={4}
                      value={customMessage}
                      onChange={(e) => setCustomMessage(e.target.value)}
                      placeholder="Describe your question, payment reference, or technical issue..."
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#E2D2B4] text-xs font-medium text-[#2C2013] placeholder:text-[#96836E] focus:outline-none focus:bg-white focus:border-[#9A6B13] resize-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {config.whatsappEnabled && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-[#167942] hover:bg-[#126436] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <WhatsAppBrandIcon className="w-3.5 h-3.5" />
                        <span>Send via WhatsApp</span>
                      </a>
                    )}
                    {config.emailEnabled && (
                      <a
                        href={emailLink}
                        className="px-4 py-2 rounded-lg bg-[#9A6B13] hover:bg-[#82580E] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Send via Email</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          </div>
        </div>
      </div>

      {/* COMPACT FOOTER */}
      <footer className="shrink-0 bg-white border-t border-[#E6DAC2] px-4 sm:px-6 lg:px-8 py-2.5">
        <div className={`${isDesktopMode ? 'w-full max-w-full' : 'max-w-5xl mx-auto'} flex items-center justify-between gap-2`}>
          <span className="text-xs text-[#6E5A48] font-medium truncate">
            {config.supportEmail}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </footer>
    </motion.div>
  );
}

