import React, { useState, useEffect, useCallback } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { ExamSimulator } from './components/ExamSimulator';
import { QuizDrill } from './components/QuizDrill';
import { WrongBookView } from './components/WrongBookView';
import { ReadinessOverviewView } from './components/ReadinessOverviewView';
import { TakeawaysView } from './components/TakeawaysView';
import { CompareTableView } from './components/CompareTableView';
import { IosLabsView } from './components/IosLabsView';
import { PitfallsView } from './components/PitfallsView';
import { SubnetCalculatorView } from './components/SubnetCalculatorView';
import { WeaknessRadarView } from './components/WeaknessRadarView';
import { ExamGuideView } from './components/ExamGuideView';
import { CCNA_FULL_QUIZ } from './data/quizBank';
import { loadWB, getUnresolvedWrongQuizList } from './utils/quizUtils';
import {
  ensureMasterySyncedWithWrongbook,
  loadMastery,
  loadQuizHistory,
  clearMasteryStorage,
  clearQuizHistoryStorage
} from './utils/progressStore';
import {
  WrongBookStore,
  ExamConfig,
  QuestionMasteryStore,
  QuizHistoryEntry
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [wrongbook, setWrongbook] = useState<WrongBookStore>({});
  const [masteryStore, setMasteryStore] = useState<QuestionMasteryStore>({});
  const [quizHistory, setQuizHistory] = useState<QuizHistoryEntry[]>([]);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [examStrategy, setExamStrategy] = useState<ExamConfig['strategy']>('weighted');
  const [examModule, setExamModule] = useState<number | undefined>(undefined);
  const [examKeyword, setExamKeyword] = useState<string | undefined>(undefined);
  const [examLaunchNonce, setExamLaunchNonce] = useState<number>(0);
  const [quizMode, setQuizMode] = useState<string | number>('all');
  const [quizLaunchNonce, setQuizLaunchNonce] = useState<number>(0);

  // Sync wrongbook, mastery & quiz history from LocalStorage
  const refreshStudyData = useCallback(() => {
    setWrongbook(loadWB());
    setMasteryStore(loadMastery());
    setQuizHistory(loadQuizHistory());
  }, []);

  useEffect(() => {
    const wb = loadWB();
    const syncedMastery = ensureMasterySyncedWithWrongbook(wb);
    setWrongbook(wb);
    setMasteryStore(syncedMastery);
    setQuizHistory(loadQuizHistory());
  }, []);

  const unresolvedCount = getUnresolvedWrongQuizList(CCNA_FULL_QUIZ).length;

  const handleSelectTab = (tab: ActiveTab) => {
    setSearchKeyword('');
    if (tab === 'quiz') {
      setQuizMode('all');
    }
    setActiveTab(tab);
  };

  const handleGoToTabWithKeyword = (tab: ActiveTab, keyword: string) => {
    setSearchKeyword(keyword);
    setActiveTab(tab);
  };

  const handleStartExamFromStrategy = (
    strategy: ExamConfig['strategy'],
    moduleId?: number,
    keyword?: string
  ) => {
    setExamStrategy(strategy);
    setExamModule(moduleId);
    setExamKeyword(keyword);
    setExamLaunchNonce(n => n + 1);
    setActiveTab('exam');
  };

  const handleStartQuizMode = (mode: string | number) => {
    setQuizMode(mode);
    setQuizLaunchNonce(n => n + 1);
    setActiveTab('quiz');
  };

  const handleClearMastery = () => {
    clearMasteryStorage();
    setMasteryStore({});
  };

  const handleClearHistory = () => {
    clearQuizHistoryStorage();
    setQuizHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-sky-500/25 selection:text-sky-200 flex flex-col">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleSelectTab}
        unresolvedCount={unresolvedCount}
      />

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'overview' && (
          <ReadinessOverviewView
            allQuestions={CCNA_FULL_QUIZ}
            wrongbook={wrongbook}
            masteryStore={masteryStore}
            quizHistory={quizHistory}
            onStartQuizMode={handleStartQuizMode}
            onStartExamWithStrategy={handleStartExamFromStrategy}
            onGoToRadar={() => handleSelectTab('radar')}
            onClearMastery={handleClearMastery}
            onClearHistory={handleClearHistory}
          />
        )}

        {activeTab === 'exam' && (
          <ExamSimulator
            key={`${examStrategy}-${examModule ?? 'none'}-${examKeyword ?? 'none'}-${examLaunchNonce}`}
            allQuestions={CCNA_FULL_QUIZ}
            wrongbook={wrongbook}
            onUpdateWrongbook={refreshStudyData}
            onGoToWrongbook={() => handleSelectTab('wrongbook')}
            onGoToRadar={() => handleSelectTab('radar')}
            initialStrategy={examStrategy}
            initialModule={examModule}
            initialKeyword={examKeyword}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizDrill
            key={`${quizMode}-${quizLaunchNonce}`}
            allQuestions={CCNA_FULL_QUIZ}
            wrongbook={wrongbook}
            onUpdateWrongbook={refreshStudyData}
            initialMode={quizMode}
          />
        )}

        {activeTab === 'wrongbook' && (
          <WrongBookView
            wrongbook={wrongbook}
            onUpdateWrongbook={refreshStudyData}
            onStartRequiz={() => handleStartExamFromStrategy('weakness')}
          />
        )}

        {activeTab === 'takeaways' && <TakeawaysView initialKeyword={searchKeyword} />}

        {activeTab === 'tables' && <CompareTableView initialKeyword={searchKeyword} />}

        {activeTab === 'labs' && <IosLabsView initialKeyword={searchKeyword} />}

        {activeTab === 'pitfalls' && <PitfallsView initialKeyword={searchKeyword} />}

        {activeTab === 'calc' && <SubnetCalculatorView />}

        {activeTab === 'radar' && (
          <WeaknessRadarView
            allQuestions={CCNA_FULL_QUIZ}
            wrongbook={wrongbook}
            onGoToTab={handleGoToTabWithKeyword}
            onGoToOverview={() => handleSelectTab('overview')}
            onStartExamWithStrategy={handleStartExamFromStrategy}
          />
        )}

        {activeTab === 'final' && <ExamGuideView />}
      </main>

      {/* Quiet Footer */}
      <footer className="mt-12 border-t border-slate-800/80 bg-slate-950 py-5 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono font-medium text-slate-400">CCNA 200-301 v1.1 </span>
            <span aria-hidden="true">·</span>
            <span>考前衝刺工作台</span>
          </div>
          <div className="text-slate-500">
            本地瀏覽器離線儲存錯題與熟練度紀錄
          </div>
        </div>
      </footer>
    </div>
  );
}
