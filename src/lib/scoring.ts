import type { Question, SectionId, TopicId } from '../features/questions/types';
import {
  countCorrectStatements,
  isAnswered,
  isMcqCorrect,
  isShortAnswerCorrect,
  type AnswerMap,
} from './answers';

/**
 * Thang 10 điểm: Phần I = 3đ (30 câu), Phần II = 2đ (4 câu), Phần III = 3đ (8 câu), Phần IV = 2đ (5 câu).
 * Mọi cấu hình điểm nằm trong khối này để dễ chỉnh.
 */
export const POINTS_PER_MCQ = 0.1;
export const POINTS_PER_SHORT_ANSWER = 0.375;
export const ESSAY_MAX_PER_QUESTION = 0.4;
/** Điểm mỗi câu Phần II theo số ý đúng (chỉ số = số ý đúng, 0–4): tỉ lệ 0,1 / 0,25 / 0,5 / 1 nhân 0,5. */
export const PART_II_POINTS: readonly number[] = [0, 0.05, 0.125, 0.25, 0.5];

/** Điểm tự luận do giáo viên nhập, theo id câu (0 – ESSAY_MAX_PER_QUESTION). */
export type EssayScoreMap = Record<string, number>;

export function roundScore(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function partIIPoints(correctCount: number): number {
  const index = Math.max(0, Math.min(PART_II_POINTS.length - 1, Math.trunc(correctCount)));
  return PART_II_POINTS[index] ?? 0;
}

export function partIIMax(): number {
  return PART_II_POINTS[PART_II_POINTS.length - 1] ?? 0;
}

export interface QuestionResult {
  id: string;
  section: SectionId;
  topic: TopicId;
  answered: boolean;
  /** false = chưa thể chấm (tự luận giáo viên chưa nhập điểm) */
  graded: boolean;
  /** Phần II: số ý đúng (0–4). Các phần khác: 1 nếu đúng, 0 nếu sai. */
  correctCount: number;
  /** Mức đạt 0–1 cho thống kê chủ đề; null nếu chưa chấm. */
  ratio: number | null;
  earned: number;
  max: number;
  /** Tính vào "câu sai" để làm lại. */
  isWrong: boolean;
}

export function scoreQuestion(
  question: Question,
  answers: AnswerMap,
  essayScores: EssayScoreMap = {},
): QuestionResult {
  const answer = answers[question.id];
  const answered = isAnswered(question, answer);
  const base = { id: question.id, section: question.section, topic: question.topic, answered, graded: true };

  switch (question.type) {
    case 'mcq_single': {
      const ok = isMcqCorrect(question, answer);
      return {
        ...base,
        correctCount: ok ? 1 : 0,
        ratio: ok ? 1 : 0,
        earned: ok ? POINTS_PER_MCQ : 0,
        max: POINTS_PER_MCQ,
        isWrong: !ok,
      };
    }
    case 'short_answer': {
      const ok = isShortAnswerCorrect(question, answer);
      return {
        ...base,
        correctCount: ok ? 1 : 0,
        ratio: ok ? 1 : 0,
        earned: ok ? POINTS_PER_SHORT_ANSWER : 0,
        max: POINTS_PER_SHORT_ANSWER,
        isWrong: !ok,
      };
    }
    case 'true_false_group': {
      const count = countCorrectStatements(question, answer);
      const total = question.statements.length;
      return {
        ...base,
        correctCount: count,
        ratio: total === 0 ? 0 : count / total,
        earned: partIIPoints(count),
        max: partIIMax(),
        isWrong: count < total,
      };
    }
    case 'essay': {
      const raw = essayScores[question.id];
      const graded = typeof raw === 'number' && Number.isFinite(raw);
      const earned = graded ? Math.max(0, Math.min(ESSAY_MAX_PER_QUESTION, raw)) : 0;
      return {
        ...base,
        graded,
        correctCount: graded && earned >= ESSAY_MAX_PER_QUESTION - 1e-9 ? 1 : 0,
        ratio: graded ? earned / ESSAY_MAX_PER_QUESTION : null,
        earned,
        max: ESSAY_MAX_PER_QUESTION,
        isWrong: graded && earned < ESSAY_MAX_PER_QUESTION - 1e-9,
      };
    }
  }
}

export interface SectionScore {
  section: SectionId;
  total: number;
  answered: number;
  /** Số câu đúng hoàn toàn (Phần II: đúng cả 4 ý; Phần IV: được điểm tối đa). */
  correct: number;
  earned: number;
  max: number;
  /** Số câu chưa chấm (chỉ Phần IV) */
  pending: number;
}

export interface TopicStat {
  topic: TopicId;
  graded: number;
  total: number;
  accuracy: number | null;
}

export interface ScoreTotals {
  /** Phần I–III, tự động chấm */
  autoEarned: number;
  autoMax: number;
  /** Phần IV, giáo viên chấm */
  essayEarned: number;
  essayMax: number;
  essayPending: number;
  essayTotal: number;
  total: number;
  max: number;
}

export interface SessionScore {
  results: QuestionResult[];
  sections: Partial<Record<SectionId, SectionScore>>;
  topics: TopicStat[];
  totals: ScoreTotals;
}

export function scoreSession(
  questions: Question[],
  answers: AnswerMap,
  essayScores: EssayScoreMap = {},
): SessionScore {
  const results = questions.map((q) => scoreQuestion(q, answers, essayScores));
  const sections: Partial<Record<SectionId, SectionScore>> = {};

  for (const r of results) {
    let s = sections[r.section];
    if (!s) {
      s = { section: r.section, total: 0, answered: 0, correct: 0, earned: 0, max: 0, pending: 0 };
      sections[r.section] = s;
    }
    s.total += 1;
    if (r.answered) s.answered += 1;
    s.earned += r.earned;
    s.max += r.max;
    if (!r.graded) s.pending += 1;
    if (r.section === 'I' || r.section === 'III') s.correct += r.correctCount;
    else if (!r.isWrong && r.graded) s.correct += 1;
  }
  for (const s of Object.values(sections)) {
    s.earned = roundScore(s.earned);
    s.max = roundScore(s.max);
  }

  const byTopic = new Map<TopicId, { sum: number; graded: number; total: number }>();
  for (const r of results) {
    const t = byTopic.get(r.topic) ?? { sum: 0, graded: 0, total: 0 };
    t.total += 1;
    if (r.ratio !== null) {
      t.graded += 1;
      t.sum += r.ratio;
    }
    byTopic.set(r.topic, t);
  }
  const topics: TopicStat[] = [...byTopic.entries()].map(([topic, t]) => ({
    topic,
    graded: t.graded,
    total: t.total,
    accuracy: t.graded === 0 ? null : t.sum / t.graded,
  }));

  const autoSections = (['I', 'II', 'III'] as const).map((id) => sections[id]);
  const autoEarned = roundScore(autoSections.reduce((n, s) => n + (s?.earned ?? 0), 0));
  const autoMax = roundScore(autoSections.reduce((n, s) => n + (s?.max ?? 0), 0));
  const essay = sections.IV;
  const essayEarned = roundScore(essay?.earned ?? 0);
  const essayMax = roundScore(essay?.max ?? 0);

  return {
    results,
    sections,
    topics,
    totals: {
      autoEarned,
      autoMax,
      essayEarned,
      essayMax,
      essayPending: essay?.pending ?? 0,
      essayTotal: essay?.total ?? 0,
      total: roundScore(autoEarned + essayEarned),
      max: roundScore(autoMax + essayMax),
    },
  };
}

/** Kiểm tra điểm tự luận do giáo viên nhập; trả về số hợp lệ hoặc null. */
export function clampEssayScore(value: number): number | null {
  if (!Number.isFinite(value) || value < 0 || value > ESSAY_MAX_PER_QUESTION + 1e-9) return null;
  return roundScore(value);
}
