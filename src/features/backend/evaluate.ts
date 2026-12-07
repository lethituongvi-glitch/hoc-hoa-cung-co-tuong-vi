import type { Question } from '../questions/types';
import { scoreSession, type SessionScore } from '../../lib/scoring';
import type { StoredSubmission } from './mapping';

export function submissionQuestions(sub: StoredSubmission): Question[] {
  return sub.questions;
}

/** Chấm lại từ đáp án gốc (không tin điểm do máy học sinh gửi). */
export function evaluateSubmission(sub: StoredSubmission): SessionScore {
  return scoreSession(sub.questions, sub.answers, sub.essayScores);
}
