import React, { useState, useMemo, useEffect } from 'react';
import { AppConfig, Question, CurrentAffairsItem, MockTest, MockTestConfig, MockTestSubjectConfig } from '../types';
import { 
  Sparkles, Check, AlertCircle, Layers, BookOpen, Clock, Award, 
  ChevronRight, ChevronLeft, CheckCircle2, RotateCcw, 
  Calendar, FileText, Zap, Shield, Play, CheckSquare, Square, ArrowLeft
} from 'lucide-react';
import { motion } from 'motion/react';
import { 
  calculateAvailableQuestionPool, 
  generateMockTestQuestions, 
  validateTestConfiguration 
} from '../utils/mockTestGenerator';
import { saveMockTestToFirestore } from '../services/mockTestService';

interface MockTestGeneratorProps {
  onClose: () => void;
  activeApp?: AppConfig;
  questions?: Question[];
  currentAffairs?: CurrentAffairsItem[];
  userEmail?: string;
  userName?: string;
  userId?: string;
  onTestCreated?: (newTest: MockTest, startImmediately?: boolean) => void;
}

export default function MockTestGenerator({
  onClose,
  activeApp,
  questions = [],
  currentAffairs = [],
  userEmail,
  userName,
  userId = 'user-guest',
  onTestCreated,
}: MockTestGeneratorProps) {
  // ... (reusing existing state and logic, adjusting rendering to full-screen)
  const [step, setStep] = useState<number>(1);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Step 1 State: General Details
  const [testTitle, setTestTitle] = useState<string>('');
  const [testType, setTestType] = useState<MockTestConfig['testType']>('custom_mixed');
  const [examStage, setExamStage] = useState<'prelims' | 'mains' | 'both'>('prelims');
  const [difficulty, setDifficulty] = useState<MockTestConfig['difficulty']>('mixed');
  const [totalQuestions, setTotalQuestions] = useState<number>(30);
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [positiveMarks, setPositiveMarks] = useState<number>(1);
  const [negativeMarks, setNegativeMarks] = useState<number>(0.25);
  const [totalMarks, setTotalMarks] = useState<number>(30);

  // Step 2 State
  const syllabus = activeApp?.syllabus || [];
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<string[]>([]);
  const [selectedCaMonths, setSelectedCaMonths] = useState<string[]>([]);

  const [itemQuestionCounts, setItemQuestionCounts] = useState<Record<string, number>>({});
  const [caQuestionCount, setCaQuestionCount] = useState<number>(10);

  useEffect(() => {
    if (!testTitle) {
      const stageName = examStage === 'both' ? 'Prelims & Mains' : examStage === 'prelims' ? 'Prelims' : 'Mains';
      setTestTitle(`${activeApp?.name || 'Exam'} Custom Mock Test (${stageName})`);
    }
  }, [examStage, activeApp?.name]);

  useEffect(() => {
    setTotalMarks(totalQuestions * positiveMarks);
  }, [totalQuestions, positiveMarks]);

  const availableUnits = useMemo(() => {
    if (selectedSubjectIds.length === 0) return [];
    return syllabus
      .filter(s => selectedSubjectIds.includes(s.id))
      .flatMap(s => (s.units || []).map(u => ({ ...u, subjectId: s.id, subjectName: s.name })));
  }, [syllabus, selectedSubjectIds]);

  const availableTopics = useMemo(() => {
    if (selectedUnitIds.length === 0) return [];
    return availableUnits
      .filter(u => selectedUnitIds.includes(u.id))
      .flatMap(u => (u.topics || []).map(t => ({ ...t, unitId: u.id, unitName: u.name, subjectId: u.subjectId })));
  }, [availableUnits, selectedUnitIds]);

  const availableCaMonths = useMemo(() => {
    const monthsSet = new Set<string>();
    (currentAffairs || []).forEach(ca => {
      if (ca && ca.month) monthsSet.add(ca.month);
    });
    return Array.from(monthsSet);
  }, [currentAffairs]);

  const poolResult = useMemo(() => {
    const currentConfig: Partial<MockTestConfig> = {
      testType,
      stage: examStage,
      difficulty,
      subjects: selectedSubjectIds.map(sId => ({
        subjectId: sId,
        unitIds: selectedUnitIds,
        topicIds: selectedTopicIds,
        questionCount: itemQuestionCounts[sId] || Math.ceil(totalQuestions / Math.max(1, selectedSubjectIds.length))
      })),
      caConfig: {
        months: selectedCaMonths,
        totalCaQuestions: selectedCaMonths.length > 0 ? caQuestionCount : 0
      }
    };

    return calculateAvailableQuestionPool(
      questions,
      currentAffairs,
      activeApp?.id,
      currentConfig
    );
  }, [questions, currentAffairs, activeApp?.id, testType, examStage, difficulty, selectedSubjectIds, selectedUnitIds, selectedTopicIds, selectedCaMonths, itemQuestionCounts, caQuestionCount, totalQuestions]);

  const validation = useMemo(() => {
    return validateTestConfiguration({
      questionCount: totalQuestions,
      durationMinutes,
      positiveMarks,
      negativeMarks,
      totalMarks
    });
  }, [totalQuestions, durationMinutes, positiveMarks, negativeMarks, totalMarks]);

  const handleToggleSubject = (sId: string) => {
    setSelectedSubjectIds(prev => {
      const exists = prev.includes(sId);
      if (exists) {
        const subj = syllabus.find(s => s.id === sId);
        const uIdsToRem = (subj?.units || []).map(u => u.id);
        setSelectedUnitIds(uPrev => uPrev.filter(id => !uIdsToRem.includes(id)));
        return prev.filter(id => id !== sId);
      } else {
        return [...prev, sId];
      }
    });
  };

  const handleToggleUnit = (uId: string) => {
    setSelectedUnitIds(prev => 
      prev.includes(uId) ? prev.filter(id => id !== uId) : [...prev, uId]
    );
  };

  const handleToggleTopic = (tId: string) => {
    setSelectedTopicIds(prev => 
      prev.includes(tId) ? prev.filter(id => id !== tId) : [...prev, tId]
    );
  };

  const handleToggleCaMonth = (m: string) => {
    setSelectedCaMonths(prev => 
      prev.includes(m) ? prev.filter(item => item !== m) : [...prev, m]
    );
  };

  const handleGenerate = async (startImmediately: boolean = false) => {
    setGenError(null);
    setIsGenerating(true);

    try {
      const subjectConfigs: MockTestSubjectConfig[] = selectedSubjectIds.map(sId => {
        const subj = syllabus.find(s => s.id === sId);
        return {
          subjectId: sId,
          subjectName: subj?.name,
          unitIds: selectedUnitIds,
          topicIds: selectedTopicIds,
          questionCount: itemQuestionCounts[sId] || Math.ceil(totalQuestions / Math.max(1, selectedSubjectIds.length))
        };
      });

      const config: MockTestConfig = {
        testType,
        stage: examStage,
        subjects: subjectConfigs,
        caConfig: {
          months: selectedCaMonths,
          totalCaQuestions: selectedCaMonths.length > 0 ? caQuestionCount : 0
        },
        difficulty,
        questionCount: totalQuestions,
        durationMinutes,
        totalMarks,
        positiveMarks,
        negativeMarks
      };

      const result = generateMockTestQuestions(
        questions,
        currentAffairs,
        activeApp?.id,
        config
      );

      if (result.error && result.questions.length === 0) {
        setGenError(result.error);
        setIsGenerating(false);
        return;
      }

      const testId = `mock-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newMockTest: MockTest = {
        id: testId,
        title: testTitle.trim() || `${activeApp?.name} Mock Test`,
        description: `Custom Generated Test with ${result.questions.length} questions.`,
        appId: activeApp?.id,
        appName: activeApp?.name,
        creatorType: 'user',
        creatorUserId: userId,
        creatorUserName: userName || userEmail || 'Aspirant',
        status: 'published',
        config,
        questionIds: result.questions.map(q => q.id),
        questions: result.questions,
        questionsCount: result.questions.length,
        durationMinutes,
        totalMarks,
        positiveMarks,
        negativeMarks,
        createdAt: new Date().toISOString()
      };

      await saveMockTestToFirestore(newMockTest);

      if (onTestCreated) onTestCreated(newMockTest, startImmediately);
      setIsGenerating(false);
      onClose();
    } catch (err: any) {
      setGenError(err.message || 'Failed to generate test.');
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FFF8E7] overflow-y-auto">
      <div className="max-w-4xl mx-auto min-h-screen flex flex-col">
        {/* Header */}
        <header className="sticky top-0 bg-[#FFF8E7]/90 backdrop-blur-sm p-4 border-b border-amber-300 flex items-center gap-4 z-10">
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-[#FFF1CC]"><ArrowLeft/></button>
          <h1 className="text-xl font-black">Mock Test Generator</h1>
        </header>

        {/* Content */}
        <main className="p-4 space-y-6">
          {/* Subjects, Units, Topics Selection */}
          <section className="space-y-4">
            <h3 className="font-black text-indigo-900">1. Select Subjects</h3>
            <div className="grid grid-cols-2 gap-2">
              {syllabus.map(s => (
                <button key={s.id} onClick={() => handleToggleSubject(s.id)} className={`p-3 rounded-xl border-2 ${selectedSubjectIds.includes(s.id) ? 'bg-[#FFF1CC] border-amber-500' : 'bg-white border-slate-200'}`}>
                  {s.name}
                </button>
              ))}
            </div>

            {availableUnits.length > 0 && (
              <>
                <h3 className="font-black text-indigo-900 pt-4">2. Select Units</h3>
                <div className="grid grid-cols-2 gap-2">
                  {availableUnits.map(u => (
                    <button key={u.id} onClick={() => handleToggleUnit(u.id)} className={`p-3 rounded-xl border-2 ${selectedUnitIds.includes(u.id) ? 'bg-[#D9FBE8] border-emerald-500' : 'bg-white border-slate-200'}`}>
                      {u.name}
                    </button>
                  ))}
                </div>
              </>
            )}

            {availableTopics.length > 0 && (
              <>
                <h3 className="font-black text-indigo-900 pt-4">3. Select Topics</h3>
                <div className="grid grid-cols-2 gap-2">
                  {availableTopics.map(t => (
                    <button key={t.id} onClick={() => handleToggleTopic(t.id)} className={`p-3 rounded-xl border-2 ${selectedTopicIds.includes(t.id) ? 'bg-[#DCEBFF] border-blue-500' : 'bg-white border-slate-200'}`}>
                      {t.name}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Generate Button */}
          <button
            onClick={() => handleGenerate(true)}
            disabled={isGenerating || !validation.isValid}
            className="w-full py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black rounded-2xl shadow-lg"
          >
            Generate Test Now
          </button>
        </main>
      </div>
    </div>
  );
}
