import {
  Question,
  RuntimeQuestion,
  WrongBookStore,
  QuestionMasteryStore,
  QuizHistoryEntry,
  DomainMasterySummary,
  OverallReadinessSummary
} from '../types';
import { MODULE_META } from '../data/ccnaData';
import { getQuestionKey } from './quizUtils';

const MASTERY_KEY = 'ccna-question-mastery';
const HISTORY_KEY = 'ccna-quiz-history';
const MAX_HISTORY_ENTRIES = 30;

export function loadMastery(): QuestionMasteryStore {
  try {
    const raw = localStorage.getItem(MASTERY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: QuestionMasteryStore = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        clean[k] = v as QuestionMasteryStore[string];
      }
    }
    return clean;
  } catch (e) {
    console.warn('Failed to load question mastery', e);
    return {};
  }
}

export function saveMastery(store: QuestionMasteryStore): void {
  try {
    localStorage.setItem(MASTERY_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('Failed to save question mastery', e);
  }
}

/**
 * One-time non-destructive backfill so existing users who already accumulated wrongbook items
 * immediately see their past attempts reflected in domain mastery & coverage.
 */
export function ensureMasterySyncedWithWrongbook(wrongbook: WrongBookStore): QuestionMasteryStore {
  const store = loadMastery();
  let changed = false;

  Object.entries(wrongbook).forEach(([key, rec]) => {
    if (!store[key]) {
      store[key] = {
        m: rec.m,
        attempts: Math.max(1, rec.count || 1) + (rec.resolved ? 1 : 0),
        correctCount: rec.resolved ? 1 : 0,
        lastCorrect: !!rec.resolved,
        lastAnsweredAt: rec.last || new Date().toISOString()
      };
      changed = true;
    }
  });

  if (changed) {
    saveMastery(store);
  }
  return store;
}

export function recordQuestionAttempt(
  question: Question | RuntimeQuestion,
  isCorrect: boolean
): QuestionMasteryStore {
  const raw = 'raw' in question && question.raw ? question.raw : (question as Question);
  const key = getQuestionKey(raw);
  const store = loadMastery();
  const prev = store[key];

  store[key] = {
    m: raw.m,
    attempts: (prev?.attempts || 0) + 1,
    correctCount: (prev?.correctCount || 0) + (isCorrect ? 1 : 0),
    lastCorrect: isCorrect,
    lastAnsweredAt: new Date().toISOString()
  };

  saveMastery(store);
  return store;
}

export function clearMasteryStorage(): void {
  saveMastery({});
}

export function loadQuizHistory(): QuizHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('Failed to load quiz history', e);
    return [];
  }
}

export function saveQuizHistory(entries: QuizHistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)));
  } catch (e) {
    console.warn('Failed to save quiz history', e);
  }
}

export function upsertQuizHistory(entry: QuizHistoryEntry): QuizHistoryEntry[] {
  const list = loadQuizHistory();
  const existingIdx = list.findIndex(item => item.id === entry.id);

  let next: QuizHistoryEntry[];
  if (existingIdx >= 0) {
    next = [entry, ...list.filter(item => item.id !== entry.id)];
  } else {
    next = [entry, ...list];
  }

  const trimmed = next.slice(0, MAX_HISTORY_ENTRIES);
  saveQuizHistory(trimmed);
  return trimmed;
}

export function clearQuizHistoryStorage(): void {
  saveQuizHistory([]);
}

export function computeReadinessSummary(
  allQuestions: Question[],
  masteryStore: QuestionMasteryStore,
  wrongbook: WrongBookStore
): OverallReadinessSummary {
  const domainMap: Record<number, Question[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [] };
  allQuestions.forEach(q => {
    if (domainMap[q.m]) {
      domainMap[q.m].push(q);
    }
  });

  let totalAttempted = 0;
  let totalMastered = 0;
  let totalUnresolvedWrong = 0;

  const domains: DomainMasterySummary[] = MODULE_META.map(meta => {
    const qs = domainMap[meta.id] || [];
    const totalQuestions = qs.length;

    let attemptedCount = 0;
    let masteredCount = 0;
    let unresolvedWrongCount = 0;

    qs.forEach(q => {
      const key = getQuestionKey(q);
      const mRec = masteryStore[key];
      const wRec = wrongbook[key];

      const isUnresolved = Boolean(wRec && !wRec.resolved);
      if (isUnresolved) unresolvedWrongCount++;

      const hasAttempt = Boolean(mRec || wRec);
      if (hasAttempt) {
        attemptedCount++;
        const isMastered = mRec
          ? mRec.lastCorrect && !isUnresolved
          : Boolean(wRec && wRec.resolved);
        if (isMastered) {
          masteredCount++;
        }
      }
    });

    totalAttempted += attemptedCount;
    totalMastered += masteredCount;
    totalUnresolvedWrong += unresolvedWrongCount;

    const coveragePct = totalQuestions > 0 ? Math.round((attemptedCount / totalQuestions) * 100) : 0;
    const accuracyPct = attemptedCount > 0 ? Math.round((masteredCount / attemptedCount) * 100) : null;
    const masteryPct = totalQuestions > 0 ? Math.round((masteredCount / totalQuestions) * 100) : 0;

    return {
      id: meta.id,
      name: meta.name,
      ciscoCode: meta.ciscoCode,
      weight: meta.weight,
      description: meta.description,
      totalQuestions,
      attemptedCount,
      masteredCount,
      coveragePct,
      accuracyPct,
      masteryPct,
      unresolvedWrongCount
    };
  });

  const totalQuestions = allQuestions.length;
  const weightedMasteryPct = Math.round(
    domains.reduce((sum, d) => sum + (d.masteryPct * d.weight) / 100, 0)
  );
  const overallCoveragePct =
    totalQuestions > 0 ? Math.round((totalAttempted / totalQuestions) * 100) : 0;
  const overallAccuracyPct =
    totalAttempted > 0 ? Math.round((totalMastered / totalAttempted) * 100) : null;

  return {
    weightedMasteryPct,
    totalQuestions,
    totalAttempted,
    totalMastered,
    overallCoveragePct,
    overallAccuracyPct,
    unresolvedWrongCount: totalUnresolvedWrong,
    domains
  };
}

export function formatRelativeTimestamp(isoOrDateStr: string): string {
  const date = new Date(isoOrDateStr);
  if (Number.isNaN(date.getTime())) {
    return isoOrDateStr;
  }
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${month}/${day} ${hour}:${minute}`;
}
