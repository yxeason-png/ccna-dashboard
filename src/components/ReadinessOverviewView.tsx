import React, { useState, useMemo } from 'react';
import {
  Question,
  WrongBookStore,
  QuestionMasteryStore,
  QuizHistoryEntry,
  ExamConfig
} from '../types';
import { TAKEAWAYS_DATA } from '../data/takeawaysData';
import { MODULE_META } from '../data/ccnaData';
import {
  computeReadinessSummary,
  formatRelativeTimestamp
} from '../utils/progressStore';
import {
  RotateCcw,
  Clock,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  ChevronDown,
  Trash2
} from 'lucide-react';
import { SafeRichText } from './SafeRichText';

interface ReadinessOverviewViewProps {
  allQuestions: Question[];
  wrongbook: WrongBookStore;
  masteryStore: QuestionMasteryStore;
  quizHistory: QuizHistoryEntry[];
  onStartQuizMode: (mode: string | number) => void;
  onStartExamWithStrategy: (
    strategy: ExamConfig['strategy'],
    moduleId?: number,
    keyword?: string
  ) => void;
  onGoToRadar: () => void;
  onClearMastery: () => void;
  onClearHistory: () => void;
}

export const ReadinessOverviewView: React.FC<ReadinessOverviewViewProps> = ({
  allQuestions,
  wrongbook,
  masteryStore,
  quizHistory,
  onStartQuizMode,
  onStartExamWithStrategy,
  onGoToRadar,
  onClearMastery,
  onClearHistory
}) => {
  // Target Exam Date State
  const [targetDate, setTargetDate] = useState<string>(() => {
    try {
      return localStorage.getItem('ccna-target-exam-date') || '';
    } catch {
      return '';
    }
  });

  // History filter & UI state
  const [historyFilter, setHistoryFilter] = useState<'all' | 'exam' | 'quiz'>('all');
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Set<string>>(new Set());
  const [confirmClearMastery, setConfirmClearMastery] = useState<boolean>(false);
  const [confirmClearHistory, setConfirmClearHistory] = useState<boolean>(false);

  const handleSaveTargetDate = (newDate: string) => {
    setTargetDate(newDate);
    try {
      if (newDate) {
        localStorage.setItem('ccna-target-exam-date', newDate);
      } else {
        localStorage.removeItem('ccna-target-exam-date');
      }
    } catch (e) {
      console.warn('Failed to save target date', e);
    }
  };

  const formatLocalDate = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const setPresetDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    handleSaveTargetDate(formatLocalDate(d));
  };

  const todayStr = useMemo(() => formatLocalDate(new Date()), []);

  const daysRemaining = useMemo(() => {
    if (!targetDate) return null;
    const parts = targetDate.split('-').map(Number);
    if (parts.length !== 3) return null;
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffTime = target.getTime() - today.getTime();
    return Math.round(diffTime / (1000 * 60 * 60 * 24));
  }, [targetDate]);

  // Random Concept Quick Check (preserved at top)
  const allConceptCards = useMemo(() => {
    return TAKEAWAYS_DATA.flatMap((m, mIdx) =>
      m.cards.map((c, cIdx) => ({
        id: `${mIdx}-${cIdx}`,
        moduleName: m.moduleName,
        question: c.question,
        answer: c.answer
      }))
    );
  }, []);

  const [conceptIdx, setConceptIdx] = useState<number>(() => {
    const total = TAKEAWAYS_DATA.reduce((acc, m) => acc + m.cards.length, 0);
    return Math.floor(Math.random() * (total || 1));
  });
  const [showConceptAnswer, setShowConceptAnswer] = useState<boolean>(false);

  const handleNextConcept = () => {
    setShowConceptAnswer(false);
    setConceptIdx(prev => {
      if (allConceptCards.length <= 1) return 0;
      let next = Math.floor(Math.random() * allConceptCards.length);
      if (next === prev) {
        next = (next + 1) % allConceptCards.length;
      }
      return next;
    });
  };

  const currentConcept = allConceptCards[conceptIdx] || allConceptCards[0];

  // Domain Readiness Calculation
  const readiness = useMemo(
    () => computeReadinessSummary(allQuestions, masteryStore, wrongbook),
    [allQuestions, masteryStore, wrongbook]
  );

  // Recent Quiz History Metrics & Filtering
  const examRecordsCount = useMemo(
    () => quizHistory.filter(h => h.source === 'exam').length,
    [quizHistory]
  );
  const quizRecordsCount = useMemo(
    () => quizHistory.filter(h => h.source === 'quiz').length,
    [quizHistory]
  );

  const recentAvgAccuracy = useMemo(() => {
    const valid = quizHistory.filter(h => h.answeredCount > 0);
    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, item) => acc + item.accuracy, 0);
    return Math.round(sum / valid.length);
  }, [quizHistory]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return quizHistory;
    return quizHistory.filter(h => h.source === historyFilter);
  }, [quizHistory, historyFilter]);

  const toggleHistoryExpand = (id: string) => {
    setExpandedHistoryIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const formatDuration = (secs?: number) => {
    if (typeof secs !== 'number' || secs <= 0) return '—';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  const handleRetryHistoryEntry = (entry: QuizHistoryEntry) => {
    if (entry.source === 'exam') {
      onStartExamWithStrategy(entry.strategy || 'weighted', entry.moduleId, entry.keyword);
    } else {
      onStartQuizMode(entry.quizMode !== undefined ? entry.quizMode : 'all');
    }
  };

  const getDomainStatus = (attempted: number, accuracyPct: number | null, masteryPct: number) => {
    if (attempted === 0 || accuracyPct === null) {
      return { label: '尚未測驗', tone: 'text-slate-500', bar: 'bg-slate-700' };
    }
    if (masteryPct >= 80 && accuracyPct >= 80) {
      return { label: '熟練達標', tone: 'text-emerald-400', bar: 'bg-emerald-500' };
    }
    if (accuracyPct >= 70) {
      return { label: '持續累積', tone: 'text-sky-400', bar: 'bg-sky-500' };
    }
    if (accuracyPct >= 50) {
      return { label: '待鞏固', tone: 'text-amber-400', bar: 'bg-amber-500' };
    }
    return { label: '需優先加強', tone: 'text-rose-400', bar: 'bg-rose-500' };
  };

  return (
    <div className="space-y-8">
      {/* 1. 隨機概念抽問 (置頂暖身) */}
      {currentConcept && (
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-amber-400">隨機概念抽問</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-sky-400 font-medium">{currentConcept.moduleName}</span>
            </div>

            <button
              type="button"
              onClick={handleNextConcept}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-950 border border-slate-800 text-slate-300 hover:text-sky-400 hover:border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>換一題</span>
            </button>
          </div>

          <div className="text-sm sm:text-base font-semibold text-slate-100 leading-relaxed">
            {currentConcept.question}
          </div>

          {!showConceptAnswer ? (
            <div>
              <button
                type="button"
                onClick={() => setShowConceptAnswer(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-slate-950 border border-dashed border-slate-700 text-sky-400 hover:border-sky-500 transition-colors cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>揭曉概念解答</span>
              </button>
            </div>
          ) : (
            <div className="rounded-md bg-slate-950 border border-emerald-500/30 p-3.5 text-xs leading-relaxed space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> 重點解析
                </span>
                <button
                  type="button"
                  onClick={() => setShowConceptAnswer(false)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  收合
                </button>
              </div>
              <SafeRichText
                className="text-slate-300"
                text={currentConcept.answer}
              />
            </div>
          )}
        </section>
      )}

      {/* 2. 認證備考進度總覽 Header & 考期倒數 */}
      <div className="pb-5 border-b border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              認證備考進度總覽
            </h1>
            {daysRemaining !== null && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold font-mono tabular-nums ${
                  daysRemaining > 0
                    ? 'text-amber-400'
                    : daysRemaining === 0
                    ? 'text-emerald-400'
                    : 'text-rose-400'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {daysRemaining > 0
                  ? `距離考期倒數 ${daysRemaining} 天`
                  : daysRemaining === 0
                  ? '今日應考'
                  : `考期已過 ${Math.abs(daysRemaining)} 天`}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {targetDate
              ? `目標考期 ${targetDate} `
              : '依 CCNA 200-301 v1.1 官方 6 大考綱權重追蹤作答覆蓋率、掌握熟練度與近期測驗紀錄'}
          </p>
        </div>

        {/* Target Date Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="date"
            value={targetDate}
            min={todayStr}
            aria-label="選擇目標考試日期"
            onChange={e => handleSaveTargetDate(e.target.value)}
            className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
          />
          {[14, 30, 60].map(days => (
            <button
              key={days}
              type="button"
              onClick={() => setPresetDays(days)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border whitespace-nowrap ${
                daysRemaining === days
                  ? 'bg-sky-500/15 text-sky-400 border-sky-500/50 font-semibold'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {days}天
            </button>
          ))}
          {targetDate && (
            <button
              type="button"
              onClick={() => handleSaveTargetDate('')}
              className="px-2 py-1.5 text-xs text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
              title="清除考期"
            >
              清除
            </button>
          )}
        </div>
      </div>

      {/* 3. Unified 4-Column Readiness KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-800 bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-400">考綱加權熟練度</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-100">
              {readiness.totalAttempted > 0 ? `${readiness.weightedMasteryPct}%` : '—'}
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              已掌握 {readiness.totalMastered} 題
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            依官方 20/20/25/10/15/10 權重計算
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-400">知識點測驗作答覆蓋率</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-sky-400">
              {readiness.overallCoveragePct}%
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {readiness.totalAttempted} / {readiness.totalQuestions} 題
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {readiness.overallAccuracyPct !== null
              ? `已作答題目掌握率 ${readiness.overallAccuracyPct}%`
              : '開始測驗後自動累積覆蓋率'}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-400">近期測驗平均正確率</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
              {recentAvgAccuracy !== null ? `${recentAvgAccuracy}%` : '—'}
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {quizHistory.length} 次紀錄
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
            抽考 {examRecordsCount} · 分章 {quizRecordsCount}
          </div>
        </div>

        <div className="p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs text-slate-400">待克服弱點錯題</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className={`font-mono text-2xl font-bold tabular-nums ${
                  readiness.unresolvedWrongCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {readiness.unresolvedWrongCount}
              </span>
              <span className="text-xs text-slate-500">題待補強</span>
            </div>
          </div>
          <div className="mt-1">
            {readiness.unresolvedWrongCount > 0 ? (
              <button
                type="button"
                onClick={onGoToRadar}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
              >
                <span>前往弱點診斷鎖定關鍵字</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">目前無待補強錯題</span>
            )}
          </div>
        </div>
      </div>

      {/* 4. 官方 6 大考綱領域熟練度追蹤 */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              官方 6 大考綱領域熟練度追蹤
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              同時對照「答題覆蓋率」與「掌握正確率」，快速辨識練習不足或觀念易錯的高權重領域
            </p>
          </div>

          {readiness.totalAttempted > 0 && (
            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              {!confirmClearMastery ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearMastery(true)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>重設熟練度統計</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearMastery();
                      setConfirmClearMastery(false);
                    }}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
                  >
                    確認重設
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearMastery(false)}
                    className="px-2 py-1 rounded-md text-xs border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    取消
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/70 text-slate-400 font-medium">
                  <th className="py-3 px-4 min-w-[240px]">考綱領域與權重</th>
                  <th className="py-3 px-4 w-52">領域熟練度</th>
                  <th className="py-3 px-4 w-40 text-right">答題覆蓋率</th>
                  <th className="py-3 px-4 w-36 text-right">掌握正確率</th>
                  <th className="py-3 px-4 w-48 text-right">快速操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {readiness.domains.map(domain => {
                  const status = getDomainStatus(
                    domain.attemptedCount,
                    domain.accuracyPct,
                    domain.masteryPct
                  );

                  return (
                    <tr key={domain.id} className="hover:bg-slate-800/25 transition-colors">
                      <td className="py-3.5 px-4 align-top">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="font-semibold text-slate-100">{domain.name}</span>
                          <span className="font-mono text-[11px] text-sky-400 tabular-nums">
                            權重 {domain.weight}%
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400 leading-relaxed line-clamp-2">
                          {domain.description}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 align-middle">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className={`font-medium ${status.tone}`}>{status.label}</span>
                          <span className="font-mono font-semibold text-slate-200 tabular-nums">
                            {domain.masteryPct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${status.bar}`}
                            style={{ width: `${domain.masteryPct}%` }}
                          />
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                          <span>已掌握 {domain.masteredCount}/{domain.totalQuestions}</span>
                          {domain.unresolvedWrongCount > 0 && (
                            <span className="text-rose-400">
                              待克服 {domain.unresolvedWrongCount}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right align-middle font-mono tabular-nums">
                        <div className="font-semibold text-slate-200">{domain.coveragePct}%</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {domain.attemptedCount} / {domain.totalQuestions} 題
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right align-middle font-mono tabular-nums">
                        <div
                          className={`font-semibold ${
                            domain.accuracyPct === null
                              ? 'text-slate-500'
                              : domain.accuracyPct >= 80
                              ? 'text-emerald-400'
                              : domain.accuracyPct >= 60
                              ? 'text-amber-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {domain.accuracyPct !== null ? `${domain.accuracyPct}%` : '—'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-sans">
                          {domain.attemptedCount > 0 ? '已作答題目' : '尚未作答'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onStartQuizMode(domain.id)}
                            className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-slate-100 transition-colors cursor-pointer"
                          >
                            分章練習
                          </button>
                          <button
                            type="button"
                            onClick={() => onStartExamWithStrategy('module', domain.id)}
                            className="px-2.5 py-1 rounded-md border border-sky-500/40 bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 font-medium transition-colors cursor-pointer"
                          >
                            模組抽考
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. 近期知識點測驗紀錄 */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">近期知識點測驗紀錄</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              自動收錄隨機抽考題交卷成績與知識點分章練習批次（最多保留最近 30 筆）
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-md border border-slate-800 bg-slate-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setHistoryFilter('all')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  historyFilter === 'all'
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                全部 ({quizHistory.length})
              </button>
              <button
                type="button"
                onClick={() => setHistoryFilter('exam')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  historyFilter === 'exam'
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                隨機抽考 ({examRecordsCount})
              </button>
              <button
                type="button"
                onClick={() => setHistoryFilter('quiz')}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  historyFilter === 'quiz'
                    ? 'bg-slate-800 text-slate-100 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                知識點測驗 ({quizRecordsCount})
              </button>
            </div>

            {quizHistory.length > 0 && (
              !confirmClearHistory ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(true)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-800 bg-slate-900 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>清除紀錄</span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearHistory();
                      setConfirmClearHistory(false);
                    }}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
                  >
                    確認清除
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearHistory(false)}
                    className="px-2 py-1 rounded-md text-xs border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    取消
                  </button>
                </div>
              )
            )}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-200">
              {quizHistory.length === 0
                ? '尚無近期測驗紀錄'
                : '此篩選分類下目前沒有測驗紀錄'}
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              完成任一次「隨機抽考題」交卷，或在「知識點測驗」作答題目後，系統會自動記錄您的答題準確率與各領域分佈。
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onStartQuizMode('all')}
                className="px-3.5 py-2 rounded-md border border-slate-800 bg-slate-950 text-xs font-medium text-slate-200 hover:border-slate-700 transition-colors cursor-pointer"
              >
                前往知識點測驗
              </button>
              <button
                type="button"
                onClick={() => onStartExamWithStrategy('weighted')}
                className="px-3.5 py-2 rounded-md bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500 transition-colors cursor-pointer"
              >
                發起隨機抽考題
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-slate-900 divide-y divide-slate-800">
            {filteredHistory.map(entry => {
              const isExpanded = expandedHistoryIds.has(entry.id);
              const activeModuleEntries = Object.entries(entry.moduleStats || {}).filter(
                ([, st]) => st && st.total > 0
              );

              return (
                <div key={entry.id} className="p-4 space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-slate-500 tabular-nums">
                          {formatRelativeTimestamp(entry.updatedAt)}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span
                          className={
                            entry.source === 'exam'
                              ? 'font-semibold text-sky-400'
                              : 'font-semibold text-emerald-400'
                          }
                        >
                          {entry.source === 'exam' ? '隨機抽考' : '知識點測驗'}
                        </span>
                        {entry.source === 'exam' && entry.examStyle && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-slate-400">
                              {entry.examStyle === 'simulation' ? '全真考場' : '即時練習'}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-sm font-semibold text-slate-100 truncate">
                        {entry.title}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 shrink-0 text-xs">
                      <div className="flex items-center gap-4 font-mono tabular-nums">
                        {typeof entry.score === 'number' && (
                          <div className="text-right">
                            <div
                              className={`font-bold ${
                                entry.isPass ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {entry.score} / 1000
                            </div>
                            <div className="text-[11px] text-slate-500 font-sans">
                              {entry.isPass ? 'PASS 達標' : 'FAIL 未達標'}
                            </div>
                          </div>
                        )}

                        <div className="text-right">
                          <div
                            className={`font-bold ${
                              entry.accuracy >= 80
                                ? 'text-emerald-400'
                                : entry.accuracy >= 60
                                ? 'text-amber-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {entry.accuracy}%
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {entry.correctCount}/{entry.answeredCount} 題
                            {entry.source === 'quiz' && entry.totalQuestions > entry.answeredCount
                              ? ` (共 ${entry.totalQuestions})`
                              : ''}
                          </div>
                        </div>

                        {entry.source === 'exam' && (
                          <div className="text-right hidden sm:block">
                            <div className="text-slate-300 font-medium">
                              {formatDuration(entry.timeSpentSeconds)}
                            </div>
                            <div className="text-[11px] text-slate-500 font-sans">耗時</div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {activeModuleEntries.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleHistoryExpand(entry.id)}
                            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
                          >
                            <span>領域明細</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRetryHistoryEntry(entry)}
                          className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-sky-400 hover:border-sky-500/50 font-medium transition-colors cursor-pointer whitespace-nowrap"
                        >
                          再測一次
                        </button>
                      </div>
                    </div>
                  </div>

                  {isExpanded && activeModuleEntries.length > 0 && (
                    <div className="pt-3 border-t border-slate-800/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {activeModuleEntries.map(([modIdStr, stat]) => {
                        const modId = Number(modIdStr);
                        const modName = MODULE_META[modId]?.name || `Module ${modId + 1}`;
                        const modRate =
                          stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
                        return (
                          <div
                            key={modIdStr}
                            className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                          >
                            <span className="text-slate-300 truncate">{modName}</span>
                            <span
                              className={`font-mono font-semibold tabular-nums shrink-0 ${
                                modRate >= 80
                                  ? 'text-emerald-400'
                                  : modRate >= 60
                                  ? 'text-amber-400'
                                  : 'text-rose-400'
                              }`}
                            >
                              {modRate}% ({stat.correct}/{stat.total})
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
