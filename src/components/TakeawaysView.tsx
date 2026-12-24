import React, { useState, useEffect } from 'react';
import { TAKEAWAYS_DATA } from '../data/takeawaysData';
import { RotateCcw, Search, X } from 'lucide-react';
import { SafeRichText } from './SafeRichText';

interface TakeawaysViewProps {
  initialKeyword?: string;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ');
}

export const TakeawaysView: React.FC<TakeawaysViewProps> = ({ initialKeyword = '' }) => {
  const [activeModuleIdx, setActiveModuleIdx] = useState<string | number>('all');
  const [searchTerm, setSearchTerm] = useState<string>(initialKeyword);
  const [flippedSet, setFlippedSet] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSearchTerm(initialKeyword);
    if (initialKeyword) {
      setActiveModuleIdx('all');
    }
  }, [initialKeyword]);

  const toggleFlip = (cardKey: string) => {
    setFlippedSet(prev => {
      const next = new Set(prev);
      if (next.has(cardKey)) {
        next.delete(cardKey);
      } else {
        next.add(cardKey);
      }
      return next;
    });
  };

  const handleResetFlips = () => {
    setFlippedSet(new Set());
  };

  const totalCards = TAKEAWAYS_DATA.reduce((sum, m) => sum + m.cards.length, 0);

  const filterCards = (cards: typeof TAKEAWAYS_DATA[0]['cards']) => {
    if (!searchTerm.trim()) {
      return cards.map((card, origIdx) => ({ card, origIdx }));
    }
    const kw = searchTerm.trim().toLowerCase();
    return cards
      .map((card, origIdx) => ({ card, origIdx }))
      .filter(
        ({ card }) =>
          card.question.toLowerCase().includes(kw) ||
          stripHtml(card.answer).toLowerCase().includes(kw)
      );
  };

  const filteredModules = TAKEAWAYS_DATA.map((m, idx) => ({
    ...m,
    idx,
    matchedCards: filterCards(m.cards)
  })).filter(m => {
    if (activeModuleIdx !== 'all' && activeModuleIdx !== m.idx) return false;
    return m.matchedCards.length > 0;
  });

  const matchedCount = filteredModules.reduce((sum, m) => sum + m.matchedCards.length, 0);

  return (
    <div className="space-y-6">
      {/* Page Header & Controls */}
      <div className="pb-5 border-b border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              考點速記翻卡
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>CCNA 六大考綱核心重點</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                已翻看 <strong className="text-slate-200">{flippedSet.size}</strong> / {totalCards}
              </span>
              {searchTerm.trim() && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-sky-400">
                    符合 {matchedCount} 張
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="搜尋 OSPF, VLAN, STP, NAT, REST..."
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

            <button
              type="button"
              onClick={handleResetFlips}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-slate-800 bg-slate-900 text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置翻面</span>
            </button>
          </div>
        </div>

        {/* Module Filter Tabs */}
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
            全部 ({totalCards})
          </button>

          {TAKEAWAYS_DATA.map((m, idx) => (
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
              {idx + 1}. {m.moduleName} ({m.cards.length})
            </button>
          ))}
        </div>
      </div>

      {/* Empty Search State */}
      {filteredModules.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-10 text-center space-y-3">
          <p className="text-sm text-slate-300">
            找不到與「<span className="font-mono font-semibold text-sky-400">{searchTerm}</span>」相符的翻卡內容
          </p>
          <p className="text-xs text-slate-500">
            建議改用簡短關鍵字（例如 OSPF、VLAN、STP、NAT、ACL、REST）或切回全部模組。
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
            <section key={mGroup.moduleName} className="space-y-4">
              <div className="flex items-baseline justify-between pb-2 border-b border-slate-800">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="text-sm font-semibold text-slate-100">
                    {mGroup.idx + 1}. {mGroup.moduleName}
                  </h2>
                  <span className="text-xs text-slate-500">
                    考綱權重 {mGroup.weight}
                  </span>
                </div>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  {mGroup.matchedCards.length} 張
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {mGroup.matchedCards.map(({ card, origIdx }) => {
                  const key = `${mGroup.moduleName}_${origIdx}`;
                  const isFlipped = flippedSet.has(key);

                  return (
                    <button
                      type="button"
                      key={key}
                      onClick={() => toggleFlip(key)}
                      className={`min-h-[200px] text-left rounded-lg border p-5 transition-colors cursor-pointer flex flex-col justify-between ${
                        isFlipped
                          ? 'border-emerald-500/40 bg-emerald-950/20'
                          : 'border-slate-800 bg-slate-900 hover:border-slate-700'
                      }`}
                    >
                      {!isFlipped ? (
                        <>
                          <div>
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mb-3">
                              <span>CARD #{String(origIdx + 1).padStart(2, '0')}</span>
                              <span>題目</span>
                            </div>
                            <div className="text-sm font-semibold text-slate-100 leading-relaxed">
                              {card.question}
                            </div>
                          </div>
                          <div className="text-[11px] text-slate-500 pt-3 mt-4 border-t border-slate-800/80">
                            點擊翻面查看解答
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <div className="flex items-center justify-between text-[11px] font-mono text-emerald-400 mb-3">
                              <span>CARD #{String(origIdx + 1).padStart(2, '0')}</span>
                              <span>速記解答</span>
                            </div>
                            <SafeRichText
                              className="text-xs leading-relaxed text-slate-200"
                              text={card.answer}
                            />
                          </div>
                          <div className="text-[11px] text-emerald-400/80 pt-3 mt-4 border-t border-emerald-500/20">
                            點擊翻回題目
                          </div>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
