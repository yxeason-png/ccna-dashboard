import React, { useState, useEffect } from 'react';
import { PITFALL_MODULES } from '../data/pitfallsData';
import { Search, ChevronDown, X } from 'lucide-react';
import { SafeRichText } from './SafeRichText';

interface PitfallsViewProps {
  initialKeyword?: string;
}

export const PitfallsView: React.FC<PitfallsViewProps> = ({ initialKeyword = '' }) => {
  const [activeModuleIdx, setActiveModuleIdx] = useState<string | number>('all');
  const [searchTerm, setSearchTerm] = useState<string>(initialKeyword);

  useEffect(() => {
    setSearchTerm(initialKeyword);
    if (initialKeyword) {
      setActiveModuleIdx('all');
    }
  }, [initialKeyword]);

  const totalPitfalls = PITFALL_MODULES.reduce((sum, m) => sum + m.items.length, 0);

  const filterItems = (items: typeof PITFALL_MODULES[0]['items']) => {
    if (!searchTerm.trim()) return items;
    const kw = searchTerm.trim().toLowerCase();
    return items.filter(
      p =>
        p.title.toLowerCase().includes(kw) ||
        p.scenario.toLowerCase().includes(kw) ||
        p.solution.replace(/<[^>]+>/g, ' ').toLowerCase().includes(kw) ||
        p.mnemonic.toLowerCase().includes(kw)
    );
  };

  const filteredModules = PITFALL_MODULES.map((m, idx) => ({
    ...m,
    idx,
    items: filterItems(m.items)
  })).filter(m => {
    if (activeModuleIdx !== 'all' && activeModuleIdx !== m.idx) return false;
    return m.items.length > 0;
  });

  const matchedCount = filteredModules.reduce((sum, m) => sum + m.items.length, 0);

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="pb-5 border-b border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              高頻觀念陷阱與破解速記
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>CCNA 六大考綱常見失分誤區</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">共 {totalPitfalls} 條</span>
              {searchTerm.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-sky-400">
                    符合 {matchedCount} 條
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="搜尋 OSPF, ExStart, Sticky, 401..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full rounded-md border border-slate-800 bg-slate-900 pl-9 pr-8 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="清除搜尋關鍵字"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Module Filters */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveModuleIdx('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeModuleIdx === 'all'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            全部 ({totalPitfalls})
          </button>

          {PITFALL_MODULES.map((m, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => setActiveModuleIdx(idx)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeModuleIdx === idx
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {m.moduleName} ({m.items.length})
            </button>
          ))}
        </div>
      </div>

      {/* Pitfalls List */}
      {filteredModules.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">
            找不到與「<span className="font-mono font-semibold text-sky-400">{searchTerm}</span>」相關的觀念陷阱
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setActiveModuleIdx('all');
            }}
            className="px-3.5 py-1.5 rounded-md border border-slate-700 bg-slate-950 text-xs font-medium text-slate-200 hover:border-slate-600 cursor-pointer"
          >
            清除篩選條件
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredModules.map(mGroup => (
            <section key={mGroup.moduleName} className="space-y-3">
              <div className="flex items-baseline justify-between pb-2 border-b border-slate-800">
                <h2 className="text-sm font-semibold text-slate-100">
                  {mGroup.moduleName}
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {mGroup.items.length} 條
                </span>
              </div>

              <div className="space-y-3">
                {mGroup.items.map((pit, pIdx) => (
                  <details
                    key={pIdx}
                    open={Boolean(searchTerm) || activeModuleIdx !== 'all'}
                    className="group rounded-lg border border-slate-800 bg-slate-900 overflow-hidden"
                  >
                    <summary className="px-4 py-3 font-semibold text-xs sm:text-sm text-slate-100 hover:bg-slate-800/40 cursor-pointer list-none flex items-center justify-between gap-2">
                      <span>{pit.title}</span>
                      <ChevronDown className="h-4 w-4 text-slate-500 shrink-0 transition-transform duration-150 group-open:rotate-180" />
                    </summary>

                    <div className="border-t border-slate-800 divide-y divide-slate-800/80 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800/80">
                        <div className="p-4 space-y-1.5 bg-rose-950/10">
                          <div className="text-[11px] font-semibold text-rose-400">
                            常見誤區情境
                          </div>
                          <div className="text-slate-300 leading-relaxed">{pit.scenario}</div>
                        </div>

                        <div className="p-4 space-y-1.5 bg-emerald-950/10">
                          <div className="text-[11px] font-semibold text-emerald-400">
                            正確判斷邏輯
                          </div>
                          <SafeRichText
                            className="text-slate-200 leading-relaxed"
                            text={pit.solution}
                          />
                        </div>
                      </div>

                      <div className="px-4 py-2.5 bg-slate-950/50 flex flex-wrap items-baseline gap-2">
                        <span className="text-[11px] font-semibold text-amber-400 shrink-0">
                          速記口訣
                        </span>
                        <span className="text-slate-200 font-medium">{pit.mnemonic}</span>
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
