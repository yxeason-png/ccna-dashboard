import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Question, RuntimeQuestion, ExamConfig, ExamResult, WrongBookStore } from '../types';
import { MODULE_META } from '../data/ccnaData';
import {
  drawRandomExam,
  getOptionLetter,
  formatOptionsText,
  detectConcept,
  recordWrong,
  resolveWrong
} from '../utils/quizUtils';
import { PRECISION_KEYWORD_RULES, questionMatchesKeyword } from '../utils/weaknessEngine';
import { recordQuestionAttempt, upsertQuizHistory } from '../utils/progressStore';
import {
  Clock,
  Flag,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Award,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  AlertTriangle,
  Send,
  Pause,
  Play,
  Search,
  X,
  Crosshair
} from 'lucide-react';

interface ExamSimulatorProps {
  allQuestions: Question[];
  wrongbook: WrongBookStore;
  onUpdateWrongbook: () => void;
  onGoToWrongbook: () => void;
  onGoToRadar: () => void;
  initialStrategy?: ExamConfig['strategy'];
  initialModule?: number;
  initialKeyword?: string;
}

export const ExamSimulator: React.FC<ExamSimulatorProps> = ({
  allQuestions,
  wrongbook,
  onUpdateWrongbook,
  onGoToWrongbook,
  onGoToRadar,
  initialStrategy,
  initialModule,
  initialKeyword
}) => {
  // Config state
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [strategy, setStrategy] = useState<ExamConfig['strategy']>(initialStrategy || 'weighted');
  const [selectedModule, setSelectedModule] = useState<number>(typeof initialModule === 'number' ? initialModule : 0);
  const [targetKeyword, setTargetKeyword] = useState<string>(initialKeyword || '');
  const [examStyle, setExamStyle] = useState<ExamConfig['style']>('simulation');
  const [timed, setTimed] = useState<boolean>(true);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(30);
  const [launchError, setLaunchError] = useState<string>('');

  // Active exam session state
  const [examActive, setExamActive] = useState<boolean>(false);
  const [examQuestions, setExamQuestions] = useState<RuntimeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, number[]>>({});
  const [flaggedIndices, setFlaggedIndices] = useState<Set<number>>(new Set());
  const [practiceSubmitted, setPracticeSubmitted] = useState<Record<number, boolean>>({});

  // Timer state
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [timeSpentSeconds, setTimeSpentSeconds] = useState<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sessionMetaRef = useRef<{
    id: string;
    title: string;
    strategy: ExamConfig['strategy'];
    examStyle: ExamConfig['style'];
    moduleId?: number;
    keyword?: string;
    startedAt: string;
  } | null>(null);

  // Confirmation modal
  const [showSubmitModal, setShowSubmitModal] = useState<boolean>(false);
  const [showNavigatorDrawer, setShowNavigatorDrawer] = useState<boolean>(false);

  // Result state
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'flagged'>('all');

  // Update default time limit when question count changes
  useEffect(() => {
    setTimeLimitMinutes(Math.max(10, Math.round(questionCount * 1.5)));
  }, [questionCount]);

  // Clear inline error when settings change
  useEffect(() => {
    if (launchError) setLaunchError('');
  }, [strategy, selectedModule, targetKeyword, questionCount]);

  // Compute live matching question count for keyword strategy
  const matchedKeywordCount = useMemo(() => {
    if (!targetKeyword.trim()) return 0;
    return allQuestions.filter(q => questionMatchesKeyword(q, targetKeyword)).length;
  }, [allQuestions, targetKeyword]);

  const activeKeywordRule = useMemo(() => {
    const trimmed = targetKeyword.trim().toLowerCase();
    if (!trimmed) return null;
    return (
      PRECISION_KEYWORD_RULES.find(
        r =>
          r.id.toLowerCase() === trimmed ||
          r.searchQuery.toLowerCase() === trimmed ||
          r.keyword.toLowerCase() === trimmed
      ) || null
    );
  }, [targetKeyword]);

  const filteredKeywordRules = useMemo(() => {
    const q = targetKeyword.trim().toLowerCase();
    if (!q || activeKeywordRule) return PRECISION_KEYWORD_RULES.slice(0, 12);
    const matches = PRECISION_KEYWORD_RULES.filter(
      r =>
        r.keyword.toLowerCase().includes(q) ||
        r.searchQuery.toLowerCase().includes(q) ||
        r.patterns.some(([p]) => p.toLowerCase().includes(q))
    );
    return matches.length > 0 ? matches.slice(0, 12) : PRECISION_KEYWORD_RULES.slice(0, 12);
  }, [targetKeyword, activeKeywordRule]);

  // Timer effect
  useEffect(() => {
    if (!examActive || isPaused || !timed) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
      setTimeSpentSeconds(prev => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [examActive, isPaused, timed]);

  const handleStartExam = () => {
    if (strategy === 'keyword' && !targetKeyword.trim()) {
      setLaunchError('請先選擇或輸入要專項測驗的技術關鍵字。');
      return;
    }

    const config: ExamConfig = {
      questionCount,
      strategy,
      selectedModule,
      targetKeyword: strategy === 'keyword' ? targetKeyword.trim() : undefined,
      style: examStyle,
      timed,
      timeLimitMinutes
    };

    const drawn = drawRandomExam(allQuestions, config, wrongbook);
    if (!drawn.length) {
      setLaunchError('無符合條件之題目，請更換關鍵字或調整抽題設定。');
      return;
    }

    const examTitle =
      strategy === 'weighted'
        ? `官方考綱權重模擬 (${drawn.length} 題)`
        : strategy === 'uniform'
        ? `全考綱範圍隨機抽考 (${drawn.length} 題)`
        : strategy === 'weakness'
        ? `錯題弱點優先衝刺 (${drawn.length} 題)`
        : strategy === 'keyword'
        ? `關鍵字專項：${activeKeywordRule ? activeKeywordRule.keyword : targetKeyword.trim()}`
        : `指定模組：${MODULE_META.find(m => m.id === selectedModule)?.name || `Module ${selectedModule + 1}`}`;

    sessionMetaRef.current = {
      id: `exam-${Date.now()}`,
      title: examTitle,
      strategy,
      examStyle,
      moduleId: strategy === 'module' ? selectedModule : undefined,
      keyword: strategy === 'keyword' ? targetKeyword.trim() : undefined,
      startedAt: new Date().toISOString()
    };

    setLaunchError('');
    setExamQuestions(drawn);
    setCurrentIndex(0);
    setUserAnswers({});
    setFlaggedIndices(new Set());
    setPracticeSubmitted({});
    setRemainingSeconds(timeLimitMinutes * 60);
    setTimeSpentSeconds(0);
    setIsPaused(false);
    setExamResult(null);
    setExamActive(true);
  };

  const handleOptionClick = (optIdx: number) => {
    const currentQ = examQuestions[currentIndex];
    if (!currentQ) return;

    if (examStyle === 'practice' && practiceSubmitted[currentIndex]) {
      return;
    }

    const currentPicks = userAnswers[currentIndex] || [];

    if (!currentQ.isMulti) {
      setUserAnswers({
        ...userAnswers,
        [currentIndex]: [optIdx]
      });

      if (examStyle === 'practice') {
        setPracticeSubmitted(prev => ({ ...prev, [currentIndex]: true }));
        const isCorrect = optIdx === currentQ.a;
        recordQuestionAttempt(currentQ, isCorrect);
        if (isCorrect) {
          resolveWrong(currentQ.raw);
        } else {
          recordWrong(currentQ, optIdx);
        }
        onUpdateWrongbook();
      }
    } else {
      let nextPicks: number[];
      if (currentPicks.includes(optIdx)) {
        nextPicks = currentPicks.filter(i => i !== optIdx);
      } else {
        if (currentPicks.length < currentQ.requiredCount) {
          nextPicks = [...currentPicks, optIdx].sort((a, b) => a - b);
        } else {
          nextPicks = currentPicks;
        }
      }
      setUserAnswers({
        ...userAnswers,
        [currentIndex]: nextPicks
      });
    }
  };

  const handlePracticeMultiSubmit = () => {
    const currentQ = examQuestions[currentIndex];
    const picks = userAnswers[currentIndex] || [];
    if (!currentQ || picks.length !== currentQ.requiredCount) return;

    setPracticeSubmitted(prev => ({ ...prev, [currentIndex]: true }));
    const correctSorted = (currentQ.a as number[]).slice().sort((a, b) => a - b);
    const userSorted = picks.slice().sort((a, b) => a - b);
    const isCorrect =
      correctSorted.length === userSorted.length &&
      correctSorted.every((v, i) => v === userSorted[i]);

    recordQuestionAttempt(currentQ, isCorrect);
    if (isCorrect) {
      resolveWrong(currentQ.raw);
    } else {
      recordWrong(currentQ, picks);
    }
    onUpdateWrongbook();
  };

  const handleToggleFlag = () => {
    setFlaggedIndices(prev => {
      const next = new Set(prev);
      if (next.has(currentIndex)) {
        next.delete(currentIndex);
      } else {
        next.add(currentIndex);
      }
      return next;
    });
  };

  const handleAutoSubmit = () => {
    calculateAndShowResult();
  };

  const calculateAndShowResult = () => {
    if (timerRef.current) clearInterval(timerRef.current);

    let correctCount = 0;
    const moduleStats: Record<number, { total: number; correct: number }> = {
      0: { total: 0, correct: 0 },
      1: { total: 0, correct: 0 },
      2: { total: 0, correct: 0 },
      3: { total: 0, correct: 0 },
      4: { total: 0, correct: 0 },
      5: { total: 0, correct: 0 }
    };

    examQuestions.forEach((q, idx) => {
      const picks = userAnswers[idx] || [];
      const isMulti = q.isMulti;
      let isCorrect = false;

      if (isMulti) {
        const correctPicks = (q.a as number[]).slice().sort((a, b) => a - b);
        const userSorted = picks.slice().sort((a, b) => a - b);
        isCorrect =
          correctPicks.length === userSorted.length &&
          correctPicks.every((val, i) => val === userSorted[i]);
      } else {
        isCorrect = picks.length === 1 && picks[0] === q.a;
      }

      if (isCorrect) {
        correctCount++;
        resolveWrong(q.raw);
      } else {
        if (examStyle === 'simulation') {
          recordWrong(q, picks.length === 1 ? picks[0] : picks);
        }
      }

      if (examStyle === 'simulation' || !practiceSubmitted[idx]) {
        if (examStyle === 'simulation' || picks.length > 0) {
          recordQuestionAttempt(q, isCorrect);
        }
      }

      if (moduleStats[q.m]) {
        moduleStats[q.m].total++;
        if (isCorrect) moduleStats[q.m].correct++;
      }
    });

    const total = examQuestions.length;
    const pct = total > 0 ? correctCount / total : 0;
    const score = Math.round(300 + 700 * pct);
    const isPass = score >= 825;

    const meta = sessionMetaRef.current;
    const nowIso = new Date().toISOString();
    upsertQuizHistory({
      id: meta?.id || `exam-${Date.now()}`,
      source: 'exam',
      title: meta?.title || `隨機抽考模擬 (${total} 題)`,
      strategy: meta?.strategy || strategy,
      examStyle: meta?.examStyle || examStyle,
      moduleId: meta?.moduleId,
      keyword: meta?.keyword,
      answeredCount: total,
      totalQuestions: total,
      correctCount,
      accuracy: Math.round(pct * 100),
      score,
      isPass,
      timeSpentSeconds,
      moduleStats,
      startedAt: meta?.startedAt || nowIso,
      updatedAt: nowIso
    });

    onUpdateWrongbook();

    const result: ExamResult = {
      totalQuestions: total,
      correctCount,
      score,
      isPass,
      timeSpentSeconds,
      moduleStats,
      questions: examQuestions,
      userAnswers,
      flaggedSet: Array.from(flaggedIndices),
      date: new Date().toLocaleString('zh-TW')
    };

    setExamResult(result);
    setExamActive(false);
    setShowSubmitModal(false);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleRequizWrongFromExam = () => {
    if (!examResult) return;
    const wrongQs = examResult.questions.filter((q, idx) => {
      const picks = examResult.userAnswers[idx] || [];
      if (q.isMulti) {
        const correctPicks = (q.a as number[]).slice().sort((a, b) => a - b);
        const userSorted = picks.slice().sort((a, b) => a - b);
        return !(
          correctPicks.length === userSorted.length &&
          correctPicks.every((v, i) => v === userSorted[i])
        );
      } else {
        return !(picks.length === 1 && picks[0] === q.a);
      }
    });

    if (!wrongQs.length) return;

    sessionMetaRef.current = {
      id: `exam-${Date.now()}`,
      title: `本次錯題重測 (${wrongQs.length} 題)`,
      strategy: 'weakness',
      examStyle,
      startedAt: new Date().toISOString()
    };

    setExamQuestions(wrongQs);
    setCurrentIndex(0);
    setUserAnswers({});
    setFlaggedIndices(new Set());
    setPracticeSubmitted({});
    setRemainingSeconds(Math.max(300, wrongQs.length * 90));
    setTimeSpentSeconds(0);
    setIsPaused(false);
    setExamResult(null);
    setExamActive(true);
  };

  /* ================= RENDER 1: POST-EXAM REPORT ================= */
  if (examResult) {
    const accuracy = Math.round((examResult.correctCount / examResult.totalQuestions) * 100);
    const wrongQuestionsCount = examResult.totalQuestions - examResult.correctCount;

    const filteredReviewQuestions = examResult.questions
      .map((q, idx) => ({ q, idx }))
      .filter(({ q, idx }) => {
        if (reviewFilter === 'flagged') return examResult.flaggedSet.includes(idx);
        if (reviewFilter === 'wrong') {
          const picks = examResult.userAnswers[idx] || [];
          if (q.isMulti) {
            const correctPicks = (q.a as number[]).slice().sort((a, b) => a - b);
            const userSorted = picks.slice().sort((a, b) => a - b);
            return !(
              correctPicks.length === userSorted.length &&
              correctPicks.every((v, i) => v === userSorted[i])
            );
          } else {
            return !(picks.length === 1 && picks[0] === q.a);
          }
        }
        return true;
      });

    return (
      <div className="space-y-6">
        {/* Scorecard Header */}
        <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800">
            <div>
              <div className="text-xs text-slate-400">
                CCNA 200-301 v1.1 知識點模擬測驗結算 · 及格門檻(非官方) 825 / 1000
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span
                  className={`font-mono text-4xl font-bold tabular-nums ${
                    examResult.isPass ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {examResult.score}
                </span>
                <span className="font-mono text-base text-slate-500">/ 1000</span>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold border ${
                    examResult.isPass
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
                  }`}
                >
                  {examResult.isPass ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> PASS
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" /> FAIL
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                {examResult.isPass
                  ? '已達到模擬認證及格標準，建議持續覆盤標記與錯題。'
                  : '未達及格門檻，建議前往弱點診斷鎖定失分關鍵字並重練錯題。'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {wrongQuestionsCount > 0 && (
                <button
                  onClick={handleRequizWrongFromExam}
                  className="flex items-center gap-1.5 rounded-md bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-500 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>重測本次錯題 ({wrongQuestionsCount})</span>
                </button>
              )}

              <button
                onClick={() => setExamResult(null)}
                className="flex items-center gap-1.5 rounded-md bg-sky-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-500 transition-colors cursor-pointer"
              >
                <span>重新抽題</span>
              </button>

              <button
                onClick={onGoToWrongbook}
                className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer"
              >
                錯題本
              </button>

              <button
                onClick={onGoToRadar}
                className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-xs font-medium text-sky-400 hover:border-sky-500/50 transition-colors cursor-pointer"
              >
                弱點診斷
              </button>
            </div>
          </div>

          {/* Unified KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 bg-slate-950/40">
            <div className="p-4">
              <div className="text-xs text-slate-400">答對率</div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-100 tabular-nums">
                {accuracy}%
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                {examResult.correctCount} / {examResult.totalQuestions} 題
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs text-slate-400">作答耗時</div>
              <div className="mt-1 font-mono text-xl font-bold text-sky-400 tabular-nums">
                {formatTime(examResult.timeSpentSeconds)}
              </div>
              <div className="text-[11px] text-slate-500">
                平均 {Math.round(examResult.timeSpentSeconds / examResult.totalQuestions)} 秒 / 題
              </div>
            </div>

            <div className="p-4">
              <div className="text-xs text-slate-400">待攻克錯題</div>
              <div className="mt-1 font-mono text-xl font-bold text-rose-400 tabular-nums">
                {wrongQuestionsCount}
              </div>
              <div className="text-[11px] text-slate-500">已自動同步至錯題本</div>
            </div>

            <div className="p-4">
              <div className="text-xs text-slate-400">複查標記</div>
              <div className="mt-1 font-mono text-xl font-bold text-amber-400 tabular-nums">
                {examResult.flaggedSet.length}
              </div>
              <div className="text-[11px] text-slate-500">作答過程已標記</div>
            </div>
          </div>
        </div>

        {/* 6 Modules Domain Performance */}
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-100 mb-3">
            官方考綱 6 大模組得分率
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {MODULE_META.map(m => {
              const stat = examResult.moduleStats[m.id] || { total: 0, correct: 0 };
              const rate = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 100;
              const isLow = stat.total > 0 && rate < 75;

              return (
                <div
                  key={m.id}
                  className="rounded-md bg-slate-950/60 border border-slate-800 p-3"
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-medium text-slate-200 truncate">{m.name}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        stat.total === 0
                          ? 'text-slate-500'
                          : isLow
                          ? 'text-rose-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {stat.total === 0 ? '無題' : `${rate}% (${stat.correct}/${stat.total})`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        stat.total === 0
                          ? 'bg-slate-700'
                          : isLow
                          ? 'bg-rose-500'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${stat.total === 0 ? 0 : rate}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Question Review Section */}
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-100">逐題覆盤與詳解</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                檢視每題作答結果、正確選項與考點解析
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-md border border-slate-800">
              <button
                onClick={() => setReviewFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  reviewFilter === 'all'
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                全部 ({examResult.totalQuestions})
              </button>
              <button
                onClick={() => setReviewFilter('wrong')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  reviewFilter === 'wrong'
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                錯題 ({wrongQuestionsCount})
              </button>
              <button
                onClick={() => setReviewFilter('flagged')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  reviewFilter === 'flagged'
                    ? 'bg-amber-500/15 text-amber-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                標記 ({examResult.flaggedSet.length})
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {filteredReviewQuestions.map(({ q, idx }) => {
              const picks = examResult.userAnswers[idx] || [];
              const isMulti = q.isMulti;
              let isCorrect = false;

              if (isMulti) {
                const correctPicks = (q.a as number[]).slice().sort((a, b) => a - b);
                const userSorted = picks.slice().sort((a, b) => a - b);
                isCorrect =
                  correctPicks.length === userSorted.length &&
                  correctPicks.every((val, i) => val === userSorted[i]);
              } else {
                isCorrect = picks.length === 1 && picks[0] === q.a;
              }

              const isFlagged = examResult.flaggedSet.includes(idx);
              const concept = detectConcept(q, q.m);

              return (
                <div
                  key={idx}
                  className={`rounded-md border p-4 ${
                    isCorrect
                      ? 'border-slate-800 bg-slate-950/40'
                      : 'border-rose-500/30 bg-rose-950/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-200">Q{idx + 1}.</span>
                      <span className="text-sky-400 font-medium">
                        {MODULE_META[q.m]?.name || '考綱'}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">
                        {isMulti ? `複選題 (應選 ${q.requiredCount} 項)` : '單選題'}
                      </span>
                      {isFlagged && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/30">
                          <Flag className="h-3 w-3" /> 已標記
                        </span>
                      )}
                    </div>

                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 答對
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400">
                        <XCircle className="h-3.5 w-3.5" /> 答錯
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-medium text-slate-100 leading-relaxed mb-3">
                    {q.q}
                  </p>

                  <div className="space-y-1.5 mb-3">
                    {q.o.map((optText, optIdx) => {
                      const isOptionAnswer = isMulti
                        ? (q.a as number[]).includes(optIdx)
                        : optIdx === q.a;
                      const isOptionPicked = picks.includes(optIdx);

                      let borderClass = 'border-slate-800 bg-slate-900/50 text-slate-300';
                      if (isOptionAnswer) {
                        borderClass = 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200';
                      } else if (isOptionPicked && !isOptionAnswer) {
                        borderClass = 'border-rose-500/50 bg-rose-500/10 text-rose-200';
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`flex items-start gap-2.5 rounded-md border p-2.5 text-xs leading-normal ${borderClass}`}
                        >
                          <span className="font-mono font-bold shrink-0">
                            {getOptionLetter(optIdx)}.
                          </span>
                          <span className="flex-1">{optText}</span>
                          {isOptionAnswer && (
                            <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                              正解
                            </span>
                          )}
                          {isOptionPicked && !isOptionAnswer && (
                            <span className="text-[11px] font-semibold text-rose-400 shrink-0">
                              你的作答
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-md bg-slate-900 border border-slate-800 p-3 text-xs leading-relaxed text-slate-300">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400 font-medium mb-1 text-[11px]">
                      <span>考點歸屬：{concept}</span>
                      <span>正確解答：{formatOptionsText(q, q.a)}</span>
                    </div>
                    <div>{q.e}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  /* ================= RENDER 2: EXAM IN PROGRESS ================= */
  if (examActive && examQuestions.length > 0) {
    const currentQ = examQuestions[currentIndex];
    const userPicks = userAnswers[currentIndex] || [];
    const isCurrentFlagged = flaggedIndices.has(currentIndex);
    const answeredCount = Object.keys(userAnswers).filter(k => (userAnswers[Number(k)] || []).length > 0).length;
    const isPracticeDone = examStyle === 'practice' && practiceSubmitted[currentIndex];

    return (
      <div className="space-y-4">
        {/* Exam Header Controller */}
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 sticky top-16 z-30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-slate-400">
                題目進度：
                <span className="font-mono text-sm text-sky-400 font-bold tabular-nums">
                  {currentIndex + 1}
                </span>
                <span className="text-slate-500 font-mono"> / {examQuestions.length}</span>
              </span>

              <span className="text-slate-600">·</span>

              <span className="text-slate-400">
                已答：
                <span className="font-mono text-slate-100 tabular-nums font-semibold">
                  {answeredCount}
                </span>
                <span className="text-slate-500">
                  {' '}(未答 {examQuestions.length - answeredCount})
                </span>
              </span>

              {flaggedIndices.size > 0 && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                    <Flag className="h-3.5 w-3.5" /> {flaggedIndices.size} 題已標記
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              {timed && (
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono text-xs font-bold tabular-nums ${
                    remainingSeconds < 300
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                      : 'bg-slate-950 border-slate-800 text-sky-400'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatTime(remainingSeconds)}</span>
                </div>
              )}

              {timed && (
                <button
                  onClick={() => setIsPaused(!isPaused)}
                  title={isPaused ? '繼續計時' : '暫停計時'}
                  className="p-1.5 rounded-md border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              )}

              <button
                onClick={() => setShowNavigatorDrawer(!showNavigatorDrawer)}
                className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-700 transition-colors cursor-pointer"
              >
                <ListOrdered className="h-3.5 w-3.5" />
                <span>題號矩陣</span>
              </button>

              <button
                onClick={() => setShowSubmitModal(true)}
                className="flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>交卷結算</span>
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3 h-1 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / examQuestions.length) * 100}%` }}
            />
          </div>

          {/* Question Navigator Drawer */}
          {showNavigatorDrawer && (
            <div className="mt-3 pt-3 border-t border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                <span>點擊題號快速跳轉</span>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-slate-700" /> 未作答
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-500" /> 已作答
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-400" /> 已標記
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 md:grid-cols-15 gap-1.5 max-h-48 overflow-y-auto p-1">
                {examQuestions.map((_, idx) => {
                  const isAnswered = (userAnswers[idx] || []).length > 0;
                  const isFlag = flaggedIndices.has(idx);
                  const isCur = idx === currentIndex;

                  let bgClass = 'bg-slate-950 text-slate-400 border-slate-800';
                  if (isAnswered) bgClass = 'bg-sky-500/15 text-sky-400 border-sky-500/40';
                  if (isFlag) bgClass = 'bg-amber-500/15 text-amber-400 border-amber-500/40';
                  if (isCur) bgClass += ' ring-1 ring-sky-400 font-bold';

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentIndex(idx);
                        setShowNavigatorDrawer(false);
                      }}
                      className={`h-8 rounded text-xs font-mono border transition-colors cursor-pointer ${bgClass}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Question Body Card */}
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-sky-400">
                {MODULE_META[currentQ.m]?.name || `Module ${currentQ.m}`}
              </span>
              <span className="text-slate-600">·</span>
              <span className={currentQ.isMulti ? 'text-amber-400 font-medium' : 'text-slate-400'}>
                {currentQ.isMulti ? `複選題 (需選 ${currentQ.requiredCount} 項)` : '單選題'}
              </span>
            </div>

            <button
              onClick={handleToggleFlag}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                isCurrentFlagged
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{isCurrentFlagged ? '已標記複查' : '標記複查'}</span>
            </button>
          </div>

          <div className="text-base font-semibold text-slate-100 leading-relaxed mb-5">
            <span className="font-mono text-sky-400 mr-2">Q{currentIndex + 1}.</span>
            {currentQ.q}
          </div>

          <div className="space-y-2.5">
            {currentQ.o.map((optText, optIdx) => {
              const isSelected = userPicks.includes(optIdx);

              let optionStyle = 'border-slate-800 bg-slate-950/60 hover:border-slate-700 text-slate-200';

              if (examStyle === 'practice' && isPracticeDone) {
                const isCorrectAns = currentQ.isMulti
                  ? (currentQ.a as number[]).includes(optIdx)
                  : optIdx === currentQ.a;

                if (isCorrectAns) {
                  optionStyle = 'border-emerald-500/60 bg-emerald-500/10 text-emerald-200';
                } else if (isSelected && !isCorrectAns) {
                  optionStyle = 'border-rose-500/60 bg-rose-500/10 text-rose-200';
                } else {
                  optionStyle = 'border-slate-800 bg-slate-950/30 text-slate-500';
                }
              } else if (isSelected) {
                optionStyle = 'border-sky-500 bg-sky-500/10 text-slate-100';
              }

              return (
                <button
                  key={optIdx}
                  onClick={() => handleOptionClick(optIdx)}
                  disabled={examStyle === 'practice' && isPracticeDone}
                  className={`w-full flex items-start gap-3 rounded-md border p-3.5 text-left text-sm leading-relaxed transition-colors cursor-pointer ${optionStyle}`}
                >
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-bold ${
                      isSelected
                        ? 'border-sky-500 bg-sky-600 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300'
                    }`}
                  >
                    {getOptionLetter(optIdx)}
                  </div>
                  <div className="flex-1 pt-0.5">{optText}</div>
                </button>
              );
            })}
          </div>

          {examStyle === 'practice' && currentQ.isMulti && !isPracticeDone && (
            <div className="mt-4 flex items-center justify-end">
              <button
                onClick={handlePracticeMultiSubmit}
                disabled={userPicks.length !== currentQ.requiredCount}
                className={`rounded-md px-4 py-2 text-xs font-medium transition-colors ${
                  userPicks.length === currentQ.requiredCount
                    ? 'bg-sky-600 text-white hover:bg-sky-500 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                確認送出 ({userPicks.length}/{currentQ.requiredCount})
              </button>
            </div>
          )}

          {examStyle === 'practice' && isPracticeDone && (
            <div className="mt-5 rounded-md bg-slate-950 border border-slate-800 p-4 text-xs leading-relaxed">
              <div className="flex items-center gap-2 mb-2 font-semibold text-sm">
                {(currentQ.isMulti
                  ? (currentQ.a as number[]).slice().sort().join('') === userPicks.slice().sort().join('')
                  : userPicks[0] === currentQ.a) ? (
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> 答對
                  </span>
                ) : (
                  <span className="text-rose-400 flex items-center gap-1.5">
                    <XCircle className="h-4 w-4" /> 答錯 · 正解為：{formatOptionsText(currentQ, currentQ.a)}
                  </span>
                )}
              </div>
              <div className="text-slate-300">{currentQ.e}</div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-6 flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium border transition-colors ${
                currentIndex === 0
                  ? 'border-slate-800 text-slate-600 cursor-not-allowed'
                  : 'border-slate-800 bg-slate-950 text-slate-200 hover:border-slate-700 cursor-pointer'
              }`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>上一題</span>
            </button>

            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {currentIndex + 1} / {examQuestions.length}
            </span>

            {currentIndex < examQuestions.length - 1 ? (
              <button
                onClick={() => setCurrentIndex(prev => Math.min(examQuestions.length - 1, prev + 1))}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-sky-600 text-white hover:bg-sky-500 transition-colors cursor-pointer"
              >
                <span>下一題</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                onClick={() => setShowSubmitModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>完成並交卷</span>
              </button>
            )}
          </div>
        </div>

        {/* Confirmation Modal */}
        {showSubmitModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
            <div className="w-full max-w-md rounded-lg border border-slate-800 bg-slate-900 p-6">
              <div className="flex items-center gap-2.5 text-amber-400 mb-3">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-base font-semibold text-slate-100">確認交卷結算？</h3>
              </div>

              <div className="space-y-2 text-xs text-slate-300 mb-5 leading-relaxed">
                <p>
                  本次測驗共 <strong className="font-mono text-slate-100">{examQuestions.length}</strong> 題，目前已作答{' '}
                  <strong className="font-mono text-sky-400">{answeredCount}</strong> 題。
                </p>
                {examQuestions.length - answeredCount > 0 && (
                  <p className="rounded-md bg-rose-500/10 border border-rose-500/30 p-2.5 text-rose-300">
                    尚有 <strong className="font-mono">{examQuestions.length - answeredCount}</strong> 題未作答，未作答題目將以答錯計分。
                  </p>
                )}
                {flaggedIndices.size > 0 && (
                  <p className="text-amber-400">
                    尚有 <strong className="font-mono">{flaggedIndices.size}</strong> 題標記為待複查。
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setShowSubmitModal(false)}
                  className="rounded-md border border-slate-800 bg-slate-950 px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 transition-colors cursor-pointer"
                >
                  繼續作答
                </button>
                <button
                  onClick={calculateAndShowResult}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors cursor-pointer"
                >
                  確認交卷評分
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ================= RENDER 3: EXAM SETUP / LAUNCHER ================= */
  const unresolvedWrongCount = Object.values(wrongbook).filter(v => !v.resolved).length;
  const selectedModuleName =
    MODULE_META.find(m => m.id === selectedModule)?.name || `Module ${selectedModule}`;

  return (
    <div className="space-y-6">
      {/* Editorial Page Header */}
      <div className="pb-5 border-b border-slate-800">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
          隨機知識點抽考題
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm text-slate-400 max-w-3xl leading-relaxed">
          依 Cisco CCNA 200-301 v1.1 官方考綱比例、知識點測驗錯題弱點或特定技術關鍵字組卷，支援選項洗牌、倒數計時與考後 1000 分制逐題覆盤。強烈建議搭配考古題練習。
        </p>
      </div>

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Exam Settings */}
        <div className="lg:col-span-2 space-y-5">
          {/* Card 1: Question Count */}
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <label className="text-sm font-semibold text-slate-200 block mb-3 select-none">
              1. 抽題數量
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { count: 10, label: '10 題', desc: '快速速測 (~15m)' },
                { count: 20, label: '20 題', desc: '標準測驗 (~30m)' },
                { count: 30, label: '30 題', desc: '單元衝刺 (~45m)' },
                { count: 50, label: '50 題', desc: '半程模擬 (~75m)' }
              ].map(item => (
                <button
                  key={item.count}
                  onClick={() => setQuestionCount(item.count)}
                  className={`rounded-md border p-3 text-left transition-colors cursor-pointer select-none ${
                    questionCount === item.count
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className={`font-mono text-base font-bold ${questionCount === item.count ? 'text-sky-400' : 'text-slate-200'}`}>
                    {item.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-400 select-none">
              <span>自訂題數</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="5"
                  max={Math.min(60, allQuestions.length)}
                  step="5"
                  value={questionCount}
                  onChange={e => setQuestionCount(Number(e.target.value))}
                  className="w-36 accent-sky-500 cursor-pointer"
                />
                <span className="font-mono font-semibold text-sky-400 tabular-nums w-12 text-right">
                  {questionCount} 題
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Drawing Strategy */}
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <label className="text-sm font-semibold text-slate-200 block mb-3 select-none">
              2. 抽題策略
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => setStrategy('weighted')}
                className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  strategy === 'weighted'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`font-semibold text-sm ${strategy === 'weighted' ? 'text-sky-400' : 'text-slate-200'}`}>
                  官方考綱權重加權
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  依官方 6 大領域比例（20 / 20 / 25 / 10 / 15 / 10%）配置各模組題數。
                </div>
              </button>

              <button
                onClick={() => setStrategy('uniform')}
                className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  strategy === 'uniform'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`font-semibold text-sm ${strategy === 'uniform' ? 'text-sky-400' : 'text-slate-200'}`}>
                  全考綱範圍隨機洗牌
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  全考綱範圍隨機抽題，不限領域分佈，快速掃描知識盲區。
                </div>
              </button>

              <button
                onClick={() => setStrategy('weakness')}
                className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  strategy === 'weakness'
                    ? 'border-rose-500 bg-rose-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`flex items-center justify-between gap-2 font-semibold text-sm ${strategy === 'weakness' ? 'text-rose-400' : 'text-slate-200'}`}>
                  <span>錯題弱點優先衝刺</span>
                  {unresolvedWrongCount > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-rose-400">
                      {unresolvedWrongCount} 題未攻克
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  優先抽取測驗錯題本中尚未攻克的題目，不足額時再由全考綱範圍隨機補足。
                </div>
              </button>

              <button
                onClick={() => setStrategy('module')}
                className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  strategy === 'module'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`font-semibold text-sm ${strategy === 'module' ? 'text-sky-400' : 'text-slate-200'}`}>
                  指定模組單元抽題
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  鎖定官方 6 大模組中的單一單元進行專項強化。
                </div>
              </button>

              <button
                onClick={() => setStrategy('keyword')}
                className={`sm:col-span-2 rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  strategy === 'keyword'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`flex items-center justify-between gap-2 font-semibold text-sm ${strategy === 'keyword' ? 'text-sky-400' : 'text-slate-200'}`}>
                  <span className="inline-flex items-center gap-1.5">
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>指定技術關鍵字專項抽題</span>
                  </span>
                  {targetKeyword.trim() && (
                    <span className="font-mono text-[11px] text-sky-400">
                      符合 {matchedKeywordCount} 題
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  精準鎖定 OSPF、STP、VLAN、ACL、NAT、WPA3 等特定關鍵字相關題目（優先納入該關鍵字之未攻克錯題）。
                </div>
              </button>
            </div>

            {/* Sub-selection for module strategy */}
            {strategy === 'module' && (
              <div className="mt-4 pt-4 border-t border-slate-800">
                <label className="text-xs font-semibold text-slate-300 block mb-2 select-none">
                  選擇目標模組
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MODULE_META.map(m => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedModule(m.id)}
                      className={`px-3 py-2 rounded-md text-xs font-medium text-left border transition-colors cursor-pointer select-none ${
                        selectedModule === m.id
                          ? 'border-sky-500 bg-sky-500/15 text-sky-400 font-semibold'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sub-selection for keyword strategy */}
            {strategy === 'keyword' && (
              <div className="mt-4 pt-4 border-t border-slate-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-300 select-none">
                    輸入或點選目標技術關鍵字
                  </label>
                  {targetKeyword.trim() && (
                    <span className="text-xs font-mono text-slate-400">
                      考綱範圍命中：
                      <strong className={matchedKeywordCount > 0 ? 'text-sky-400' : 'text-rose-400'}>
                        {matchedKeywordCount}
                      </strong>{' '}
                      題
                    </span>
                  )}
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    placeholder="輸入關鍵字，例如 OSPF, STP, LACP, ACL, NAT, EUI-64..."
                    value={targetKeyword}
                    onChange={e => setTargetKeyword(e.target.value)}
                    className="w-full rounded-md border border-slate-800 bg-slate-950 pl-9 pr-8 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                  />
                  {targetKeyword && (
                    <button
                      type="button"
                      onClick={() => setTargetKeyword('')}
                      aria-label="清除關鍵字"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-slate-200 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {filteredKeywordRules.map(rule => {
                    const isPicked =
                      activeKeywordRule?.id === rule.id ||
                      targetKeyword.trim().toLowerCase() === rule.searchQuery.toLowerCase();
                    return (
                      <button
                        key={rule.id}
                        type="button"
                        onClick={() => setTargetKeyword(rule.searchQuery)}
                        className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer select-none ${
                          isPicked
                            ? 'border-sky-500 bg-sky-500/15 text-sky-400 font-medium'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                        }`}
                      >
                        {rule.keyword}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Card 3: Exam Style & Timer */}
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <label className="text-sm font-semibold text-slate-200 block mb-3 select-none">
              3. 考試模式與計時
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                onClick={() => setExamStyle('simulation')}
                className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  examStyle === 'simulation'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`font-semibold text-sm ${examStyle === 'simulation' ? 'text-sky-400' : 'text-slate-200'}`}>
                  考場模式 (Strict Simulation)
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  作答過程不揭露答案，支援標記複查與跳題，交卷後統一產出 1000 分成績單。
                </div>
              </button>

              <button
                onClick={() => setExamStyle('practice')}
                className={`rounded-md border p-3.5 text-left transition-colors cursor-pointer select-none ${
                  examStyle === 'practice'
                    ? 'border-sky-500 bg-sky-500/10'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className={`font-semibold text-sm ${examStyle === 'practice' ? 'text-sky-400' : 'text-slate-200'}`}>
                  即時解析練習模式 (Practice Mode)
                </div>
                <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                  每題作答後立即顯示正解與考點說明，答錯即時寫入錯題本。
                </div>
              </button>
            </div>

            {/* Timer Toggle */}
            <div className="mt-4 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-slate-200 select-none">倒數計時器</div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {timed
                    ? `限時 ${timeLimitMinutes} 分鐘（平均每題 ${(timeLimitMinutes / questionCount).toFixed(1)} 分鐘）`
                    : '不限制時間'}
                </div>
              </div>

              <button
                onClick={() => setTimed(!timed)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer select-none ${
                  timed
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {timed ? '已開啟計時' : '無限制時間'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Launch Summary */}
        <div className="space-y-5">
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-100 mb-4 flex items-center gap-2 select-none">
              <Award className="h-4 w-4 text-sky-400" />
              <span>測驗規格預覽</span>
            </h3>

            <dl className="space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                <dt className="text-slate-400">目標題數</dt>
                <dd className="font-mono font-semibold text-slate-100 tabular-nums">
                  {questionCount} 題
                </dd>
              </div>

              <div className="flex items-start justify-between gap-3 pb-2.5 border-b border-slate-800">
                <dt className="text-slate-400 shrink-0">抽題策略</dt>
                <dd className="font-medium text-sky-400 text-right">
                  {strategy === 'weighted'
                    ? '考綱比例加權'
                    : strategy === 'uniform'
                    ? '全考綱範圍隨機抽題'
                    : strategy === 'weakness'
                    ? '錯題弱點優先'
                    : strategy === 'keyword'
                    ? `關鍵字專項：${activeKeywordRule ? activeKeywordRule.keyword : targetKeyword.trim() || '未指定'}`
                    : `指定模組：${selectedModuleName}`}
                </dd>
              </div>

              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                <dt className="text-slate-400">測驗模式</dt>
                <dd className="font-medium text-slate-200">
                  {examStyle === 'simulation' ? '全真考場' : '即時解析練習'}
                </dd>
              </div>

              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                <dt className="text-slate-400">考試時間</dt>
                <dd className="font-mono text-slate-200 tabular-nums font-medium">
                  {timed ? `${timeLimitMinutes} 分鐘` : '不限時間'}
                </dd>
              </div>

              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                <dt className="text-slate-400">及格門檻</dt>
                <dd className="font-mono font-semibold text-emerald-400">825 / 1000</dd>
              </div>

              <div className="flex items-center justify-between">
                <dt className="text-slate-400">洗牌機制</dt>
                <dd className="font-medium text-slate-200">題序與選項洗牌</dd>
              </div>
            </dl>

            {launchError && (
              <div className="mt-4 rounded-md border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
                {launchError}
              </div>
            )}

            <button
              onClick={handleStartExam}
              className="mt-5 w-full rounded-md bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 transition-colors cursor-pointer"
            >
              開始測驗
            </button>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400 leading-relaxed">
            <div className="font-semibold text-slate-200 mb-1.5 flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-sky-400" />
              <span>考場配速建議</span>
            </div>
            CCNA 200-301 v1.1 真實考試約 70 至 90 題（限時 120 分鐘，非英語母語可自動加時 30 分鐘）。平時建議每日以 20 題維持題感，考前一週集中重練考古題錯題。
          </div>
        </div>
      </div>
    </div>
  );
};
