import { questionById } from '../questions';
import type { Question } from '../questions/types';
import { scoreSession, type SessionScore } from '../../lib/scoring';
import type { StoredSubmission } from './mapping';

export function submissionQuestions(sub: StoredSubmission): Question[] {
  return sub.questionIds
    .map((id) => questionById.get(id))
    .filter((q): q is Question => q !== undefined);
}

/** Chấm lại từ đáp án gốc (không tin điểm do máy học sinh gửi). */
export function evaluateSubmission(sub: StoredSubmission): SessionScore {
  return scoreSession(submissionQuestions(sub), sub.answers, sub.essayScores);
}
