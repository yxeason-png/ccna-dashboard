import React, { useState, useEffect } from 'react';
import { COMPARE_MODULES } from '../data/compareData';
import { Search, ChevronDown, X } from 'lucide-react';
import { SafeRichText } from './SafeRichText';

interface CompareTableViewProps {
  initialKeyword?: string;
}

export const CompareTableView: React.FC<CompareTableViewProps> = ({ initialKeyword = '' }) => {
  const [activeModuleIdx, setActiveModuleIdx] = useState<string | number>('all');
  const [searchTerm, setSearchTerm] = useState<string>(initialKeyword);

  useEffect(() => {
    setSearchTerm(initialKeyword);
    if (initialKeyword) {
      setActiveModuleIdx('all');
    }
  }, [initialKeyword]);

  const totalTables = COMPARE_MODULES.reduce((sum, m) => sum + m.tables.length, 0);

  const filterTables = (tables: typeof COMPARE_MODULES[0]['tables']) => {
    if (!searchTerm.trim()) return tables;
    const kw = searchTerm.trim().toLowerCase();
    return tables.filter(t => {
      const matchTitle = t.title.toLowerCase().includes(kw);
      const matchContent = t.rows.some(r =>
        r.some(c => c.replace(/<[^>]+>/g, ' ').toLowerCase().includes(kw))
      );
      return matchTitle || matchContent;
    });
  };

  const filteredModules = COMPARE_MODULES.map((m, idx) => ({
    ...m,
    idx,
    tables: filterTables(m.tables)
  })).filter(m => {
    if (activeModuleIdx !== 'all' && activeModuleIdx !== m.idx) return false;
    return m.tables.length > 0;
  });

  const matchedCount = filteredModules.reduce((sum, m) => sum + m.tables.length, 0);

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="pb-5 border-b border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              易混淆概念對照表
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>{totalTables} 份核心規格與協定對照</span>
              {searchTerm.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-sky-400">
                    符合 {matchedCount} 份
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="搜尋 OSPF, VLAN, LACP, NAT..."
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
            全部 ({totalTables})
          </button>

          {COMPARE_MODULES.map((m, idx) => (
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
              {idx + 1}. {m.moduleName} ({m.tables.length})
            </button>
          ))}
        </div>
      </div>

      {/* Tables List */}
      {filteredModules.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">
            找不到與「<span className="font-mono font-semibold text-sky-400">{searchTerm}</span>」相關的對照表
          </p>
          <p className="text-xs text-slate-500">
            請嘗試簡短關鍵字（如 STP、NAT、SSH、OSPF）。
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
                  {mGroup.idx + 1}. {mGroup.moduleName}
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {mGroup.tables.length} 表
                </span>
              </div>

              <div className="space-y-3">
                {mGroup.tables.map((tbl, tIdx) => (
                  <details
                    key={tIdx}
                    open={Boolean(searchTerm) || activeModuleIdx !== 'all'}
                    className="group rounded-lg border border-slate-800 bg-slate-900 overflow-hidden"
                  >
                    <summary className="px-4 py-3 font-semibold text-xs sm:text-sm text-slate-100 hover:bg-slate-800/40 cursor-pointer list-none flex items-center justify-between gap-2">
                      <span>{tbl.title}</span>
                      <ChevronDown className="h-4 w-4 text-slate-500 shrink-0 transition-transform duration-150 group-open:rotate-180" />
                    </summary>

                    <div className="border-t border-slate-800 overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <tbody>
                          {tbl.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className={
                                rIdx === 0
                                  ? 'bg-slate-950 font-semibold text-slate-200 border-b border-slate-800'
                                  : 'border-b border-slate-800/60 last:border-b-0 hover:bg-slate-800/25 text-slate-300'
                              }
                            >
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-2.5 px-4 align-top leading-relaxed ${
                                    cIdx === 0 ? 'font-semibold text-slate-200 w-36 shrink-0' : ''
                                  }`}
                                >
                                  <SafeRichText as="span" text={cell} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
