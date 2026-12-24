import React from 'react';
import {
  Sun,
  Moon,
  Terminal,
  ExternalLink
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type ActiveTab =
  | 'exam'
  | 'quiz'
  | 'wrongbook'
  | 'overview'
  | 'takeaways'
  | 'tables'
  | 'labs'
  | 'pitfalls'
  | 'calc'
  | 'radar'
  | 'final';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  unresolvedCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab, unresolvedCount }) => {
  const { theme, toggleTheme } = useTheme();

  const navItems: { id: ActiveTab; label: string; badge?: number }[] = [
    { id: 'overview', label: '備考總覽' },
    { id: 'takeaways', label: '翻卡記憶' },
    { id: 'tables', label: '易混淆對照' },
    { id: 'labs', label: 'IOS 指令' },
    { id: 'pitfalls', label: '陷阱避坑' },
    { id: 'calc', label: '子網計算機' },
    { id: 'quiz', label: '知識點測驗' },
    { id: 'exam', label: '隨機抽考題' },
    { id: 'radar', label: '弱點診斷' },
    { id: 'wrongbook', label: '錯題本', badge: unresolvedCount },
    { id: 'final', label: '考前提醒' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800 bg-slate-950/95 backdrop-blur-sm">
      <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 sm:px-6 py-2">
        {/* Brand */}
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className="flex items-baseline gap-2 min-w-0 text-left cursor-pointer group"
        >
          <span className="font-mono text-sm font-bold tracking-tight text-sky-400">
            CCNA 200-301 v1.1
          </span>
          <span className="hidden sm:inline text-sm font-semibold text-slate-200 group-hover:text-slate-100 transition-colors truncate">
            考前衝刺工作台
          </span>
        </button>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '切換為亮色主題' : '切換為深色主題'}
            title={theme === 'dark' ? '切換為亮色模式' : '切換為深色模式'}
            className="flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-slate-100 hover:border-slate-700 transition-colors cursor-pointer select-none whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">亮色</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-sky-400" />
                <span className="hidden sm:inline">深色</span>
              </>
            )}
          </button>

          <a
            href="https://netlab-ccna.yxpeng-eason.workers.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/60 hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Terminal className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>Lab 實作模擬題 (beta)</span>
            <ExternalLink className="h-3 w-3 opacity-60 shrink-0" />
          </a>

          {activeTab !== 'exam' && (
            <button
              type="button"
              onClick={() => setActiveTab('exam')}
              className="flex items-center gap-1.5 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>隨機抽考題</span>
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Underline Tab Navigation */}
      <nav
        aria-label="主導覽選單"
        className="w-full border-t border-slate-800/80 bg-slate-950 px-4 sm:px-6 overflow-x-auto"
      >
        <div className="mx-auto flex w-full max-w-7xl items-center gap-1">
          {navItems.map(item => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center gap-1.5 px-3 py-2.5 text-xs whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? item.id === 'wrongbook'
                      ? 'text-rose-400 font-semibold'
                      : 'text-slate-100 font-semibold'
                    : 'text-slate-400 hover:text-slate-200 font-medium'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-rose-400">
                    ({item.badge})
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-2 bottom-0 h-0.5 ${
                      item.id === 'wrongbook' ? 'bg-rose-500' : 'bg-sky-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
};
