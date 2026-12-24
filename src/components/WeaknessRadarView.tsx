import React, { useMemo, useState } from 'react';
import { Question, WrongBookStore } from '../types';
import { CCNA_TAXONOMY, REMEDIATION_GUIDE, MODULE_META } from '../data/ccnaData';
import { detectConcept } from '../utils/quizUtils';
import { buildWeaknessKeywordReport } from '../utils/weaknessEngine';
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react';
import { ActiveTab } from './Navbar';

interface WeaknessRadarViewProps {
  allQuestions: Question[];
  wrongbook: WrongBookStore;
  onGoToTab: (tab: ActiveTab, keyword: string) => void;
  onGoToOverview: () => void;
  onStartExamWithStrategy: (
    strategy: 'weakness' | 'module' | 'keyword',
    moduleId?: number,
    keyword?: string
  ) => void;
}

export const WeaknessRadarView: React.FC<WeaknessRadarViewProps> = ({
  allQuestions,
  wrongbook,
  onGoToTab,
  onGoToOverview,
  onStartExamWithStrategy
}) => {
  const [keywordScope, setKeywordScope] = useState<'unresolved' | 'all'>('unresolved');
  const [keywordFilter, setKeywordFilter] = useState<string>('');
  const [expandedKeywordIds, setExpandedKeywordIds] = useState<Set<string>>(new Set());
  const [showOnlyErrorDomains, setShowOnlyErrorDomains] = useState<boolean>(true);

  const toggleExpand = (id: string) => {
    setExpandedKeywordIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // 1. Keyword-level precision report
  const allKeywordEntries = useMemo(
    () => buildWeaknessKeywordReport(wrongbook, allQuestions),
    [wrongbook, allQuestions]
  );

  const visibleKeywordEntries = useMemo(() => {
    const q = keywordFilter.trim().toLowerCase();
    return allKeywordEntries.filter(entry => {
      if (keywordScope === 'unresolved' && entry.unresolved === 0) return false;
      if (q) {
        const hitKw = entry.keyword.toLowerCase().includes(q);
        const hitSearch = entry.searchQuery.toLowerCase().includes(q);
        const hitTerm = entry.matchedTerms.some(t => t.toLowerCase().includes(q));
        const hitConcept = entry.conceptName.toLowerCase().includes(q);
        if (!hitKw && !hitSearch && !hitTerm && !hitConcept) return false;
      }
      return true;
    });
  }, [allKeywordEntries, keywordScope, keywordFilter]);

  // 2. 22 Taxonomy concept aggregation
  const conceptRows = useMemo(() => {
    const stats: Record<
      string,
      { totalWrongs: number; unresolved: number; m: number; keywords: Set<string> }
    > = {};

    CCNA_TAXONOMY.forEach(tax => {
      stats[tax.name] = { totalWrongs: 0, unresolved: 0, m: tax.m, keywords: new Set() };
    });

    Object.values(wrongbook).forEach(item => {
      const concept = detectConcept(item, item.m);
      if (!stats[concept]) {
        stats[concept] = { totalWrongs: 0, unresolved: 0, m: item.m, keywords: new Set() };
      }
      stats[concept].totalWrongs += item.count || 1;
      if (!item.resolved) {
        stats[concept].unresolved++;
      }
    });

    allKeywordEntries.forEach(k => {
      if (stats[k.conceptName]) {
        stats[k.conceptName].keywords.add(k.searchQuery);
      }
    });

    return Object.entries(stats)
      .map(([name, data]) => ({
        name,
        m: data.m,
        totalWrongs: data.totalWrongs,
        unresolved: data.unresolved,
        keywords: Array.from(data.keywords).slice(0, 4)
      }))
      .sort((a, b) => b.unresolved - a.unresolved || b.totalWrongs - a.totalWrongs);
  }, [wrongbook, allKeywordEntries]);

  // 3. Summary metrics
  const totalUnresolved = Object.values(wrongbook).filter(v => !v.resolved).length;
  const totalWrongRecords = Object.keys(wrongbook).length;
  const activeKeywordsCount = allKeywordEntries.filter(k => k.unresolved > 0).length;
  const affectedDomainsCount = conceptRows.filter(c => c.unresolved > 0).length;

  const topUnresolvedKeyword = useMemo(() => {
    const unresolved = allKeywordEntries.filter(k => k.unresolved > 0);
    return unresolved.length > 0 ? unresolved[0] : null;
  }, [allKeywordEntries]);

  const maxSeverity = Math.max(1, ...allKeywordEntries.map(k => k.severity));
  const maxConceptWrongs = Math.max(1, ...conceptRows.map(c => c.totalWrongs));

  const displayedConcepts = showOnlyErrorDomains
    ? conceptRows.filter(c => c.unresolved > 0 || c.totalWrongs > 0)
    : conceptRows;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-slate-800 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            弱點考點與關鍵字診斷
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            聚焦失分明細與特定技術關鍵字補強，一鍵對應翻卡、對照表、IOS 指令、陷阱與專項抽考。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoToOverview}
            className="px-3 py-2 rounded-md border border-slate-800 bg-slate-900 text-xs font-medium text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            檢視 6 大領域總覽
          </button>

          <button
            type="button"
            onClick={() => onStartExamWithStrategy('weakness')}
            disabled={totalUnresolved === 0}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              totalUnresolved > 0
                ? 'bg-sky-600 text-white hover:bg-sky-500 cursor-pointer'
                : 'border border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
            }`}
          >
            發起弱點優先抽題考 ({totalUnresolved})
          </button>
        </div>
      </div>

      {/* Unified KPI Strip (Micro-level diagnostic focus; macro 6-domain readiness lives in Overview) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 rounded-lg border border-slate-800 bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        <div className="p-4">
          <div className="text-xs text-slate-400">待克服錯題</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-100">
            {totalUnresolved}
            <span className="ml-1.5 text-xs font-normal text-slate-500">/ {totalWrongRecords} 筆紀錄</span>
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-400">鎖定弱點關鍵字</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-rose-400">
            {activeKeywordsCount}
            <span className="ml-1.5 text-xs font-normal text-slate-500">個待補強詞彙</span>
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-400">受影響考綱次領域</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-400">
            {affectedDomainsCount}
            <span className="ml-1.5 text-xs font-normal text-slate-500">/ {CCNA_TAXONOMY.length} 次領域</span>
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs text-slate-400">最急需補強關鍵字</div>
          <div className="mt-1 text-sm font-semibold text-slate-100 truncate pt-1">
            {topUnresolvedKeyword ? topUnresolvedKeyword.keyword : '目前無待克服弱點'}
          </div>
          {topUnresolvedKeyword && (
            <div className="mt-0.5 font-mono text-[11px] text-rose-400 tabular-nums">
              待克服 {topUnresolvedKeyword.unresolved} 題 · 累計錯 {topUnresolvedKeyword.totalWrongs} 次
            </div>
          )}
        </div>
      </div>

      {/* Section 1: Precision Keyword Weakness Lock */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              特定關鍵字弱點鎖定
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              透過詞彙邊界比對技術術語，鎖定高頻出錯的具體協定、指令與觀念，點擊即可帶入關鍵字複習或專項抽考。
            </p>
          </div>

          {allKeywordEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-md border border-slate-800 bg-slate-900 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setKeywordScope('unresolved')}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    keywordScope === 'unresolved'
                      ? 'bg-slate-800 text-slate-100 font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  待克服 ({activeKeywordsCount})
                </button>
                <button
                  type="button"
                  onClick={() => setKeywordScope('all')}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                    keywordScope === 'all'
                      ? 'bg-slate-800 text-slate-100 font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  全部紀錄 ({allKeywordEntries.length})
                </button>
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="篩選弱點關鍵字..."
                  value={keywordFilter}
                  onChange={e => setKeywordFilter(e.target.value)}
                  className="w-full rounded-md border border-slate-800 bg-slate-900 pl-8 pr-7 py-1 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />
                {keywordFilter && (
                  <button
                    type="button"
                    onClick={() => setKeywordFilter('')}
                    aria-label="清除篩選"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {allKeywordEntries.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              目前尚未累積錯題紀錄
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              在「知識點測驗」或「隨機抽考題」作答並出現錯誤後，系統會自動精準拆解失分關鍵字並顯示於此處。
            </p>
          </div>
        ) : visibleKeywordEntries.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-emerald-400">
              {keywordFilter
                ? `找不到符合「${keywordFilter}」的弱點關鍵字`
                : '所有已記錄的弱點關鍵字皆已攻克'}
            </p>
            {keywordScope === 'unresolved' && !keywordFilter && (
              <button
                type="button"
                onClick={() => setKeywordScope('all')}
                className="text-xs text-sky-400 hover:underline cursor-pointer"
              >
                檢視歷史已攻克關鍵字紀錄
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-slate-900 divide-y divide-slate-800">
            {visibleKeywordEntries.map((entry, idx) => {
              const guide = REMEDIATION_GUIDE[entry.conceptName];
              const isExpanded = expandedKeywordIds.has(entry.id);
              const pct = Math.min(100, Math.round((entry.severity / maxSeverity) * 100));
              const modName = MODULE_META[entry.moduleId]?.name || `Module ${entry.moduleId + 1}`;
              const isCritical = entry.unresolved >= 2 || entry.totalWrongs >= 3;

              return (
                <div key={entry.id} className="p-4 sm:p-5 space-y-3">
                  {/* Top Row: Keyword Title & Metrics */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-mono text-xs text-slate-500 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-slate-100">
                          {entry.keyword}
                        </h3>
                        <span className="text-xs text-slate-500">·</span>
                        <span className="text-xs text-slate-400">{modName}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                        <span>檢索詞：</span>
                        <span className="font-mono text-sky-400 font-medium">{entry.searchQuery}</span>
                        {entry.matchedTerms.length > 0 && (
                          <>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-slate-500">
                              命中術語：
                              <span className="font-mono text-slate-300">
                                {entry.matchedTerms.join(', ')}
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                      <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                        <span
                          className={`font-semibold ${
                            entry.unresolved === 0
                              ? 'text-emerald-400'
                              : isCritical
                              ? 'text-rose-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {entry.unresolved === 0
                            ? '已攻克'
                            : isCritical
                            ? `高風險 · 待克服 ${entry.unresolved} 題`
                            : `待克服 ${entry.unresolved} 題`}
                        </span>
                        <span className="text-slate-600">/</span>
                        <span className="text-slate-400">累計錯 {entry.totalWrongs} 次</span>
                      </div>
                      <div className="w-28 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${
                            entry.unresolved === 0
                              ? 'bg-emerald-500'
                              : isCritical
                              ? 'bg-rose-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Remediation Advice */}
                  {guide && (
                    <p className="text-xs text-slate-400 leading-relaxed">
                      <span className="text-slate-300 font-medium">
                        考綱 {entry.conceptName.split(' ')[0]} 補強要點：
                      </span>
                      {guide.summary}
                    </p>
                  )}

                  {/* Precision Action Bar: Direct Keyword-Filtered Study Links + Keyword Drill */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-slate-500 mr-1">帶入關鍵字「{entry.searchQuery}」：</span>

                      {entry.resources.takeaways > 0 && (
                        <button
                          type="button"
                          onClick={() => onGoToTab('takeaways', entry.searchQuery)}
                          className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-500/60 hover:text-sky-400 transition-colors cursor-pointer font-mono tabular-nums"
                        >
                          翻卡 ({entry.resources.takeaways})
                        </button>
                      )}

                      {entry.resources.tables > 0 && (
                        <button
                          type="button"
                          onClick={() => onGoToTab('tables', entry.searchQuery)}
                          className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-500/60 hover:text-sky-400 transition-colors cursor-pointer font-mono tabular-nums"
                        >
                          對照表 ({entry.resources.tables})
                        </button>
                      )}

                      {entry.resources.labs > 0 && (
                        <button
                          type="button"
                          onClick={() => onGoToTab('labs', entry.searchQuery)}
                          className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-500/60 hover:text-sky-400 transition-colors cursor-pointer font-mono tabular-nums"
                        >
                          IOS 指令 ({entry.resources.labs})
                        </button>
                      )}

                      {entry.resources.pitfalls > 0 && (
                        <button
                          type="button"
                          onClick={() => onGoToTab('pitfalls', entry.searchQuery)}
                          className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-500/60 hover:text-sky-400 transition-colors cursor-pointer font-mono tabular-nums"
                        >
                          陷阱 ({entry.resources.pitfalls})
                        </button>
                      )}

                      {entry.resources.takeaways === 0 &&
                        entry.resources.tables === 0 &&
                        entry.resources.labs === 0 &&
                        entry.resources.pitfalls === 0 &&
                        guide?.kw && (
                          <button
                            type="button"
                            onClick={() =>
                              onGoToTab((guide.tab as ActiveTab) || 'tables', guide.kw)
                            }
                            className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-300 hover:border-sky-500/60 hover:text-sky-400 transition-colors cursor-pointer"
                          >
                            檢視對應考綱資料
                          </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleExpand(entry.id)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer"
                      >
                        <span>錯題明細 ({entry.records.length})</span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-150 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onStartExamWithStrategy(
                            entry.resources.quizTotal > 0 ? 'keyword' : 'module',
                            entry.moduleId,
                            entry.resources.quizTotal > 0 ? entry.id : undefined
                          )
                        }
                        className="flex items-center gap-1 px-3 py-1 rounded-md bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>
                          {entry.resources.quizTotal > 0
                            ? `關鍵字專項考 (${entry.resources.quizTotal} 題)`
                            : '抽此模組考題'}
                        </span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  {/* Expandable Wrong Question Evidence */}
                  {isExpanded && (
                    <div className="mt-2 pt-3 border-t border-slate-800/70 space-y-2.5">
                      {entry.records.map(({ key, record }) => (
                        <div
                          key={key}
                          className="rounded-md border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
                            <span>
                              {record.resolved ? '已攻克' : '待克服'} · 錯誤 {record.count} 次 · {record.last}
                            </span>
                          </div>
                          <p className="text-slate-200 font-medium leading-relaxed">{record.q}</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 text-[11px]">
                            <div className="text-rose-400">
                              <span className="text-slate-500">曾選：</span>
                              {record.yourAns}
                            </div>
                            <div className="text-emerald-400">
                              <span className="text-slate-500">正解：</span>
                              {record.correct}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Full 22 Taxonomy Distribution Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800">
          <h2 className="text-base font-semibold text-slate-100">
            官方考綱 22 大次領域分佈
          </h2>

          <div className="flex items-center rounded-md border border-slate-800 bg-slate-900 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setShowOnlyErrorDomains(false)}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                !showOnlyErrorDomains
                  ? 'bg-slate-800 text-slate-100 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              全部 ({conceptRows.length})
            </button>
            <button
              type="button"
              onClick={() => setShowOnlyErrorDomains(true)}
              className={`px-2.5 py-1 rounded transition-colors cursor-pointer ${
                showOnlyErrorDomains
                  ? 'bg-slate-800 text-slate-100 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              僅有錯題 ({conceptRows.filter(c => c.totalWrongs > 0).length})
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 font-medium">
                <th className="py-2.5 px-4 w-48">所屬模組</th>
                <th className="py-2.5 px-4">考綱次領域與命中關鍵字</th>
                <th className="py-2.5 px-4 w-44 text-right">錯題統計</th>
                <th className="py-2.5 px-4 w-28 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {displayedConcepts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    目前沒有任何失分領域紀錄。
                  </td>
                </tr>
              ) : (
                displayedConcepts.map(c => {
                  const hasError = c.unresolved > 0 || c.totalWrongs > 0;
                  const modLabel = MODULE_META[c.m]?.name || `M${c.m + 1}`;
                  const barPct = hasError
                    ? Math.max(8, Math.round((c.totalWrongs / maxConceptWrongs) * 100))
                    : 0;

                  return (
                    <tr key={c.name} className="hover:bg-slate-800/25">
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {modLabel}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-200">{c.name}</div>
                        {c.keywords.length > 0 && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span>關聯關鍵字：</span>
                            {c.keywords.map(kw => (
                              <button
                                key={kw}
                                type="button"
                                onClick={() => onGoToTab('tables', kw)}
                                className="font-mono text-sky-400 hover:underline cursor-pointer"
                              >
                                {kw}
                              </button>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {hasError ? (
                          <div className="inline-flex flex-col items-end gap-1">
                            <span className="font-mono tabular-nums font-medium text-rose-400">
                              待克服 {c.unresolved} / 累計 {c.totalWrongs}
                            </span>
                            <div className="w-24 h-1 rounded-full bg-slate-800 overflow-hidden">
                              <div
                                className="h-full bg-rose-500"
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="font-mono text-emerald-400/90">無錯題</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onStartExamWithStrategy('module', c.m)}
                          className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300 font-medium cursor-pointer"
                        >
                          <span>模組抽考</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
