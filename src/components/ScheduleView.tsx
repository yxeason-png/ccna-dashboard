import React, { useState, useEffect, useMemo } from 'react';
import { SCHEDULE_DATA } from '../data/scheduleData';
import { TAKEAWAYS_DATA } from '../data/takeawaysData';
import {
  RotateCcw,
  Clock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CheckCircle2,
  Columns,
  Eye,
  EyeOff,
  HelpCircle
} from 'lucide-react';

interface StageGroup {
  name: string;
  startDay: number;
  endDay: number;
  desc: string;
}

const STAGES: StageGroup[] = [
  { name: '打地基', startDay: 1, endDay: 7, desc: '網路架構、實體層、OSI/TCP模型與 IPv4/IPv6' },
  { name: '路由深潛', startDay: 8, endDay: 14, desc: 'OSPF 鄰居狀態、路由仲裁、ACL 與 NAT 實測' },
  { name: '存取層與安全', startDay: 15, endDay: 21, desc: 'STP 根橋選舉、EtherChannel、WLAN 與 L2 安全' },
  { name: '衝刺收尾', startDay: 22, endDay: 30, desc: 'IP 服務 (DHCP/QoS)、自動化 SDN、全真模考與考前總驗收' }
];

export const ScheduleView: React.FC = () => {
  const [checkedDays, setCheckedDays] = useState<Record<number, boolean>>({});
  const [targetDate, setTargetDate] = useState<string>(() => {
    try {
      return localStorage.getItem('ccna-target-exam-date') || '';
    } catch {
      return '';
    }
  });
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});
  const [hideStageCol, setHideStageCol] = useState<boolean>(false);
  const [hideRatioCol, setHideRatioCol] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ccna-prog');
      if (saved) {
        setCheckedDays(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Failed to load schedule progress', e);
    }
  }, []);

  const toggleDay = (day: number) => {
    const next = { ...checkedDays, [day]: !checkedDays[day] };
    setCheckedDays(next);
    try {
      localStorage.setItem('ccna-prog', JSON.stringify(next));
    } catch (e) {
      console.warn('Failed to save schedule progress', e);
    }
  };

  const handleConfirmReset = () => {
    setCheckedDays({});
    try {
      localStorage.removeItem('ccna-prog');
    } catch (e) {
      console.warn('Failed to clear schedule progress', e);
    }
    setConfirmReset(false);
  };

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

  const recommendedStudyDay = useMemo(() => {
    if (daysRemaining === null) return null;
    if (daysRemaining <= 0) return 30;
    if (daysRemaining > 30) return 1;
    return 31 - daysRemaining;
  }, [daysRemaining]);

  const allConceptCards = useMemo(() => {
    return TAKEAWAYS_DATA.flatMap((m, mIdx) =>
      m.cards.map((c, cIdx) => ({
        id: `${mIdx}-${cIdx}`,
        moduleName: m.moduleName,
        weight: m.weight,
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

  const completedCount = Object.values(checkedDays).filter(Boolean).length;
  const progressPct = Math.round((completedCount / SCHEDULE_DATA.length) * 100);

  const toggleStage = (stageName: string) => {
    setCollapsedStages(prev => ({
      ...prev,
      [stageName]: !prev[stageName]
    }));
  };

  const areAllStagesCollapsed = useMemo(() => {
    return STAGES.every(s => !!collapsedStages[s.name]);
  }, [collapsedStages]);

  const toggleAllStages = () => {
    if (areAllStagesCollapsed) {
      setCollapsedStages({});
    } else {
      const all: Record<string, boolean> = {};
      STAGES.forEach(s => {
        all[s.name] = true;
      });
      setCollapsedStages(all);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. 隨機概念抽問 (Topmost) */}
      {currentConcept && (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-amber-400">隨機概念抽問</span>
              <span className="text-slate-600">·</span>
              <span className="text-sky-400 font-medium">{currentConcept.moduleName}</span>
            </div>

            <button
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
                  onClick={() => setShowConceptAnswer(false)}
                  className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  收合
                </button>
              </div>
              <div
                className="text-slate-300"
                dangerouslySetInnerHTML={{ __html: currentConcept.answer }}
              />
            </div>
          )}
        </div>
      )}

      {/* 2. 30 天考前衝刺排程 Header & Exam Countdown */}
      <div className="pb-5 border-b border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              30 天考前衝刺排程
            </h1>
            {daysRemaining !== null && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border font-mono tabular-nums ${
                  daysRemaining > 0
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                    : daysRemaining === 0
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {daysRemaining > 0
                  ? `倒數 ${daysRemaining} 天`
                  : daysRemaining === 0
                  ? '今日應考'
                  : `考期已過 ${Math.abs(daysRemaining)} 天`}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {targetDate
              ? `目標考期 ${targetDate}${recommendedStudyDay ? ` · 建議進度 Day ${recommendedStudyDay}` : ''}`
              : '設定目標考試日期以自動標記每日建議進度'}
          </p>
        </div>

        {/* Date Picker Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            type="date"
            value={targetDate}
            min={todayStr}
            onChange={e => handleSaveTargetDate(e.target.value)}
            className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500 cursor-pointer"
          />
          {[14, 30, 60].map(days => (
            <button
              key={days}
              onClick={() => setPresetDays(days)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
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
              onClick={() => handleSaveTargetDate('')}
              className="px-2 py-1.5 text-xs text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
              title="清除日期"
            >
              清除
            </button>
          )}
        </div>
      </div>

      {/* 3. 總體完成進度 */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-slate-400">總體完成進度</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-slate-100 tabular-nums">
                {progressPct}%
              </span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                ({completedCount} / {SCHEDULE_DATA.length} 天)
              </span>
            </div>
          </div>

          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              disabled={completedCount === 0}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                completedCount === 0
                  ? 'border-slate-800 text-slate-600 cursor-not-allowed'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 cursor-pointer'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
              <span>重設進度</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleConfirmReset}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
              >
                確認清空
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded-md text-xs border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                取消
              </button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="h-2 w-full rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs text-slate-400">
            {STAGES.map(stage => {
              const days = SCHEDULE_DATA.filter(
                d => d.day >= stage.startDay && d.day <= stage.endDay
              );
              const done = days.filter(d => !!checkedDays[d.day]).length;
              return (
                <div key={stage.name} className="flex items-center justify-between sm:block rounded-md border border-slate-800/80 bg-slate-950/50 px-3 py-2">
                  <span className="text-slate-300 font-medium">{stage.name}</span>
                  <span className="sm:block sm:mt-0.5 font-mono text-slate-400 tabular-nums">
                    {done} / {days.length} 天
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={toggleAllStages}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-800 bg-slate-900 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer"
          >
            {areAllStagesCollapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-sky-400" />
                <span>展開全部階段</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5 text-sky-400" />
                <span>收合全部階段</span>
              </>
            )}
          </button>

          <span className="text-xs text-slate-500 hidden sm:inline">
            點擊階段列可單獨收合，點擊任一日程列即可勾選完成
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 flex items-center gap-1 mr-1">
            <Columns className="h-3.5 w-3.5" />
            <span>欄位</span>
          </span>

          <button
            onClick={() => setHideStageCol(!hideStageCol)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer border ${
              hideStageCol
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {hideStageCol ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            <span>階段</span>
          </button>

          <button
            onClick={() => setHideRatioCol(!hideRatioCol)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer border ${
              hideRatioCol
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            {hideRatioCol ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            <span>理論:實作</span>
          </button>
        </div>
      </div>

      {/* Main Schedule Table */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-semibold select-none">
                <th className="py-3 px-4 w-24">Day</th>
                {!hideStageCol && <th className="py-3 px-4 w-28">階段</th>}
                <th className="py-3 px-4">核心複習重點</th>
                {!hideRatioCol && <th className="py-3 px-4 w-28">理論 : 實作</th>}
                <th className="py-3 px-4 w-16 text-center">完成</th>
              </tr>
            </thead>

            <tbody>
              {STAGES.map(stage => {
                const stageDays = SCHEDULE_DATA.filter(
                  d => d.day >= stage.startDay && d.day <= stage.endDay
                );
                const stageCompleted = stageDays.filter(d => !!checkedDays[d.day]).length;
                const stagePct = Math.round((stageCompleted / stageDays.length) * 100);
                const isCollapsed = !!collapsedStages[stage.name];

                return (
                  <React.Fragment key={stage.name}>
                    <tr
                      onClick={() => toggleStage(stage.name)}
                      className="bg-slate-950/80 border-t border-b border-slate-800 hover:bg-slate-800/40 transition-colors cursor-pointer select-none"
                    >
                      <td
                        colSpan={5 - (hideStageCol ? 1 : 0) - (hideRatioCol ? 1 : 0)}
                        className="py-2.5 px-4"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sky-400">
                              {isCollapsed ? (
                                <ChevronRight className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </span>
                            <span className="font-semibold text-slate-100">
                              {stage.name} (Day {stage.startDay}–{stage.endDay})
                            </span>
                            <span className="text-[11px] text-slate-400 hidden sm:inline">
                              · {stage.desc}
                            </span>
                          </div>

                          <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                            {stageCompleted} / {stageDays.length} ({stagePct}%)
                          </span>
                        </div>
                      </td>
                    </tr>

                    {!isCollapsed &&
                      stageDays.map(item => {
                        const isChecked = !!checkedDays[item.day];
                        const isTodayRecommended = item.day === recommendedStudyDay;

                        return (
                          <tr
                            key={item.day}
                            onClick={() => toggleDay(item.day)}
                            className={`border-b border-slate-800/60 transition-colors cursor-pointer ${
                              isTodayRecommended
                                ? 'bg-sky-500/10 text-slate-100'
                                : isChecked
                                ? 'bg-emerald-500/5 text-slate-400'
                                : 'hover:bg-slate-800/30 text-slate-200'
                            }`}
                          >
                            <td className="py-3 px-4 font-mono font-semibold text-sky-400 whitespace-nowrap">
                              <span>Day {item.day}</span>
                              {isTodayRecommended && (
                                <span className="ml-1.5 inline-flex items-center text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-400 font-sans font-semibold">
                                  今日
                                </span>
                              )}
                            </td>

                            {!hideStageCol && (
                              <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                                {item.stage}
                              </td>
                            )}

                            <td className="py-3 px-4 leading-relaxed">
                              <span className={isChecked ? 'line-through opacity-70' : ''}>
                                {item.focus}
                              </span>
                            </td>

                            {!hideRatioCol && (
                              <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                                {item.ratio}
                              </td>
                            )}

                            <td className="py-3 px-4 text-center">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleDay(item.day)}
                                onClick={e => e.stopPropagation()}
                                className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-sky-500 cursor-pointer"
                              />
                            </td>
                          </tr>
                        );
                      })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
