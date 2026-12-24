export interface Question {
  m: number; // 0 to 5 (Module index)
  q: string; // Question text
  o: string[]; // Options array
  a: number | number[]; // Correct index or array of indices
  e: string; // Explanation
}

export interface RuntimeQuestion {
  raw: Question;
  m: number;
  q: string;
  e: string;
  o: string[];
  a: number | number[];
  isMulti: boolean;
  requiredCount: number;
}

export interface WrongBookRecord {
  q: string;
  correct: string;
  yourAns: string;
  m: number;
  e: string;
  resolved: boolean;
  count: number;
  last: string;
}

export type WrongBookStore = Record<string, WrongBookRecord>;

export type ExamStrategy = 'weighted' | 'uniform' | 'module' | 'weakness' | 'keyword';
export type ExamStyle = 'simulation' | 'practice';

export interface ExamConfig {
  questionCount: number;
  strategy: ExamStrategy;
  selectedModule?: number;
  targetKeyword?: string;
  style: ExamStyle;
  timed: boolean;
  timeLimitMinutes: number; // e.g. 1.5 min per question or fixed
}

export interface WeaknessKeywordEntry {
  id: string;
  keyword: string;
  searchQuery: string;
  moduleId: number;
  conceptName: string;
  unresolved: number;
  totalWrongs: number;
  severity: number;
  matchedTerms: string[];
  records: { key: string; record: WrongBookRecord }[];
  resources: {
    takeaways: number;
    tables: number;
    labs: number;
    pitfalls: number;
    quizTotal: number;
  };
}

export interface ExamUserAnswer {
  questionIndex: number;
  selectedIndices: number[];
  isFlagged: boolean;
  isAnswered: boolean;
}

export interface ExamResult {
  totalQuestions: number;
  correctCount: number;
  score: number; // 0 to 1000
  isPass: boolean;
  timeSpentSeconds: number;
  moduleStats: Record<number, { total: number; correct: number }>;
  questions: RuntimeQuestion[];
  userAnswers: Record<number, number[]>;
  flaggedSet: number[];
  date: string;
}

export interface QuestionMasteryRecord {
  m: number;
  attempts: number;
  correctCount: number;
  lastCorrect: boolean;
  lastAnsweredAt: string;
}

export type QuestionMasteryStore = Record<string, QuestionMasteryRecord>;

export type QuizHistorySource = 'exam' | 'quiz';

export interface QuizHistoryEntry {
  id: string;
  source: QuizHistorySource;
  title: string;
  strategy?: ExamStrategy;
  examStyle?: ExamStyle;
  moduleId?: number;
  keyword?: string;
  quizMode?: string | number;
  answeredCount: number;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  score?: number;
  isPass?: boolean;
  timeSpentSeconds?: number;
  moduleStats: Record<number, { total: number; correct: number }>;
  startedAt: string;
  updatedAt: string;
}

export interface DomainMasterySummary {
  id: number;
  name: string;
  ciscoCode: string;
  weight: number;
  description: string;
  totalQuestions: number;
  attemptedCount: number;
  masteredCount: number;
  coveragePct: number;
  accuracyPct: number | null;
  masteryPct: number;
  unresolvedWrongCount: number;
}

export interface OverallReadinessSummary {
  weightedMasteryPct: number;
  totalQuestions: number;
  totalAttempted: number;
  totalMastered: number;
  overallCoveragePct: number;
  overallAccuracyPct: number | null;
  unresolvedWrongCount: number;
  domains: DomainMasterySummary[];
}

