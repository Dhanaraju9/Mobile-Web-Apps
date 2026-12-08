import React from 'react';
import DesktopSidebar from './DesktopSidebar';
import DesktopHeader from './DesktopHeader';
import DesktopStudentHome from './DesktopStudentHome';
import DesktopPracticeArena from './DesktopPracticeArena';
import DesktopSyllabusView from './DesktopSyllabusView';
import CurrentAffairsView from '../CurrentAffairsView';
import MockTestsList from '../MockTestsList';
import { BookmarksDashboard } from '../BookmarksDashboard';
import PerformanceBoard from '../PerformanceBoard';
import LeaderboardView from '../LeaderboardView';
import ProfileView from '../ProfileView';
import { AppConfig, AppState, BookmarkItem, MockTest, MockTestAttempt, Question, SubscriptionPackage, CurrentAffairsItem, Poster } from '../../types';

interface DesktopLayoutProps {
  state: AppState;
  activeApp: AppConfig;
  setActiveAppId: (id: string) => void;
  currentView: string;
  onSelectView: (view: any) => void;
  activePracticeSession: any;
  onBackFromPractice: () => void;
  onQuestionAnswered: (qId: string, opt: 'A' | 'B' | 'C' | 'D', isCorrect: boolean) => void;
  onSelectSubtopic: (subjectId: string, unitId: string, topicId: string, subtopic: string) => void;
  onSelectSubject?: (subjectId: string) => void;
  onSelectSet?: (subjectId: string, unitId: string, topicId: string, setId: number, setName: string) => void;
  onOpenTheoryNotes?: (subjectId: string, unitId: string, topicId: string) => void;
  onRefresh: () => void;
  isSaving: boolean;
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  onSwitchExperience: () => void;
  onOpenSettings: () => void;
  onOpenPracticeAppearance: () => void;
  onOpenSupport: () => void;
  onOpenAdmin: () => void;
  onOpenSubscriptions: () => void;
  onOpenGenerator: () => void;
  onStartMockTest: (test: MockTest) => void;
  onDeleteMockTest: (testId: string) => void;
  onOpenCheckout: (pack: SubscriptionPackage) => void;
  onOpenSubscriptionPlans: () => void;
  bookmarks: BookmarkItem[];
  onUpdateBookmarks: (newBookmarks: BookmarkItem[]) => void;
  onLaunchBookmarkQuiz: (quizConfig: any) => void;
  mockTests: MockTest[];
  mockTestAttempts: MockTestAttempt[];
  currentUserUid?: string;
  currentUserName?: string;
  currentUserEmail?: string;
  isLoggedIn: boolean;
  isAdminLoggedIn: boolean;
  onLogout: () => void;
}

export default function DesktopLayout({
  state,
  activeApp,
  setActiveAppId,
  currentView,
  onSelectView,
  activePracticeSession,
  onBackFromPractice,
  onQuestionAnswered,
  onSelectSubtopic,
  onSelectSubject,
  onSelectSet,
  onOpenTheoryNotes,
  onRefresh,
  isSaving,
  selectedLanguage,
  onLanguageChange,
  onSwitchExperience,
  onOpenSettings,
  onOpenPracticeAppearance,
  onOpenSupport,
  onOpenAdmin,
  onOpenSubscriptions,
  onOpenGenerator,
  onStartMockTest,
  onDeleteMockTest,
  onOpenCheckout,
  onOpenSubscriptionPlans,
  bookmarks,
  onUpdateBookmarks,
  onLaunchBookmarkQuiz,
  mockTests,
  mockTestAttempts,
  currentUserUid,
  currentUserName,
  currentUserEmail,
  isLoggedIn,
  isAdminLoggedIn,
  onLogout,
}: DesktopLayoutProps) {
  return (
    <div className="min-h-screen w-full flex bg-gradient-to-br from-[#F4F6FD] via-[#FAF8FF] to-[#F1FAF6] font-sans text-slate-900 antialiased overflow-x-hidden selection:bg-purple-200 selection:text-purple-900">
      {/* 1. PROFESSIONAL FIXED DESKTOP SIDEBAR */}
      <DesktopSidebar
        activeApp={activeApp}
        currentView={currentView}
        onSelectView={onSelectView}
        onOpenSettings={onOpenSettings}
        onOpenPracticeAppearance={onOpenPracticeAppearance}
        onOpenSupport={onOpenSupport}
        onOpenAdmin={onOpenAdmin}
        onOpenSubscriptions={onOpenSubscriptions}
        onSwitchExperience={onSwitchExperience}
        isAdminLoggedIn={isAdminLoggedIn}
        onLogout={onLogout}
        isLoggedIn={isLoggedIn}
      />

      {/* 2. MAIN DESKTOP COLUMN (Top Navigation + Content Workspace) */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        {/* TOP BAR */}
        <DesktopHeader
          apps={state.apps}
          activeApp={activeApp}
          onSelectApp={setActiveAppId}
          onRefresh={onRefresh}
          isSaving={isSaving}
          currentView={currentView}
          onSelectView={onSelectView}
          selectedLanguage={selectedLanguage}
          onLanguageChange={onLanguageChange}
          onSwitchExperience={onSwitchExperience}
          onOpenPracticeAppearance={onOpenPracticeAppearance}
          onOpenSettings={onOpenSettings}
          isPracticeMode={!!activePracticeSession}
          userName={currentUserName || 'Aspirant'}
          userEmail={currentUserEmail}
          isLoggedIn={isLoggedIn}
          onLogout={onLogout}
        />

        {/* WORKSPACE CONTENT ARENA */}
        <main className="flex-1 px-6 lg:px-10 py-6 overflow-x-hidden">
          {activePracticeSession ? (
            /* ACTIVE MCQ PRACTICE ARENA (DESKTOP) */
            <DesktopPracticeArena
              activeApp={activeApp}
              subjectId={activePracticeSession.subjectId}
              unitId={activePracticeSession.unitId}
              topicId={activePracticeSession.topicId}
              subtopic={activePracticeSession.subtopic || ''}
              setId={activePracticeSession.setId}
              setName={activePracticeSession.setName}
              customQuestions={activePracticeSession.customQuestions}
              questions={state.questions}
              practiceMode={activePracticeSession.practiceMode || (activePracticeSession.setId !== undefined || activePracticeSession.setName ? 'sets' : 'subtopics')}
              shuffleOptions={activePracticeSession.shuffleOptions}
              countdownMinutes={activePracticeSession.countdownMinutes}
              onQuestionAnswered={onQuestionAnswered}
              onBackToHome={onBackFromPractice}
              selectedLanguage={selectedLanguage}
              onLanguageChange={onLanguageChange}
            />
          ) : currentView === 'home' ? (
            /* DASHBOARD & SUBJECTS (DESKTOP) */
            <DesktopStudentHome
              activeApp={activeApp}
              apps={state.apps}
              questions={state.questions}
              posters={state.posters || []}
              currentAffairs={state.currentAffairs || []}
              subscriptions={state.subscriptions || []}
              onSelectSubtopic={onSelectSubtopic}
              onSelectSubject={onSelectSubject}
              onOpenCheckout={onOpenCheckout}
              onOpenSubscriptionPlans={onOpenSubscriptionPlans}
              onNavigateToCurrentAffairs={() => onSelectView('current-affairs')}
              onNavigateToMockTests={() => onSelectView('mock-tests')}
              onNavigateToBookmarks={() => onSelectView('bookmarks')}
              onOpenGenerator={onOpenGenerator}
              selectedLanguage={selectedLanguage}
            />
          ) : currentView === 'syllabus' ? (
            /* SYLLABUS HIERARCHY (DESKTOP) */
            <DesktopSyllabusView
              activeApp={activeApp}
              questions={state.questions}
              onSelectSubtopic={onSelectSubtopic}
              onSelectSet={onSelectSet}
              onSelectSubject={onSelectSubject}
              onBackToHome={() => onSelectView('home')}
              onOpenTheoryNotes={onOpenTheoryNotes}
              selectedLanguage={selectedLanguage}
            />
          ) : currentView === 'mock-tests' ? (
            /* MOCK TESTS (DESKTOP) */
            <div className="max-w-[1600px] mx-auto">
              <MockTestsList
                mockTests={mockTests}
                mockTestAttempts={mockTestAttempts}
                activeApp={activeApp}
                userId={currentUserUid || 'user-guest'}
                onOpenGenerator={onOpenGenerator}
                onStartTest={onStartMockTest}
                onDeleteTest={onDeleteMockTest}
              />
            </div>
          ) : currentView === 'current-affairs' ? (
            /* CURRENT AFFAIRS (DESKTOP) */
            <div className="max-w-[1600px] mx-auto">
              <CurrentAffairsView
                activeApp={activeApp}
                currentAffairs={state.currentAffairs || []}
                caFacts={state.caFacts || []}
                caMcqPacks={state.caMcqPacks || []}
                caMagazines={state.caMagazines || []}
                onBackToHome={() => onSelectView('home')}
                selectedLanguage={selectedLanguage}
                onLanguageChange={onLanguageChange}
              />
            </div>
          ) : currentView === 'bookmarks' ? (
            /* BOOKMARKS (DESKTOP) */
            <div className="max-w-[1600px] mx-auto">
              <BookmarksDashboard
                bookmarks={bookmarks}
                onUpdateBookmarks={onUpdateBookmarks}
                appConfig={activeApp}
                userId={currentUserUid || undefined}
                onNavigateToPractice={() => onSelectView('home')}
                onLaunchBookmarkQuiz={onLaunchBookmarkQuiz}
              />
            </div>
          ) : currentView === 'performance' ? (
            /* PERFORMANCE ANALYTICS (DESKTOP) */
            <div className="max-w-[1600px] mx-auto">
              <PerformanceBoard
                activeApp={activeApp}
                apps={state.apps || []}
                questions={state.questions || []}
                mockTests={mockTests}
                mockTestAttempts={mockTestAttempts}
                bookmarks={bookmarks}
                userId={currentUserUid || undefined}
                onOpenBookmarks={() => onSelectView('bookmarks')}
                onOpenMockTests={() => onSelectView('mock-tests')}
                onOpenSyllabus={(subjectId) => {
                  if (onSelectSubject && subjectId) onSelectSubject(subjectId);
                  onSelectView('syllabus');
                }}
              />
            </div>
          ) : currentView === 'leaderboard' ? (
            /* LEADERBOARD (DESKTOP) */
            <div className="max-w-[1600px] mx-auto">
              <LeaderboardView
                activeApp={activeApp}
                apps={state.apps || []}
                mockTestAttempts={mockTestAttempts}
                userId={currentUserUid || undefined}
                onStartPractice={() => onSelectView('syllabus')}
                onOpenMockTests={() => onSelectView('mock-tests')}
              />
            </div>
          ) : currentView === 'profile' ? (
            /* PROFILE (DESKTOP) */
            <div className="max-w-[1600px] mx-auto">
              <ProfileView
                activeApp={activeApp}
                subscriptions={state.subscriptions || []}
                subscriptionHistory={state.subscriptionHistory || []}
                paymentHistory={state.paymentHistory || []}
                onOpenCheckout={onOpenCheckout}
                onLogout={onLogout}
                onOpenSettings={onOpenSettings}
                onOpenSupport={onOpenSupport}
                onOpenLeaderboard={() => onSelectView('leaderboard')}
              />
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}
