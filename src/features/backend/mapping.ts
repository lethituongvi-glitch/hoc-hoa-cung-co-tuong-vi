import { BUILTIN_INDEX } from '../exams/registry';
import { BUILTIN_EXAM_ID, type ExamIndex } from '../exams/types';
import type { Question } from '../questions/types';
import { isValidAnswerShape, type AnswerMap } from '../../lib/answers';
import { ESSAY_MAX_PER_QUESTION, type EssayScoreMap } from '../../lib/scoring';
import type { Session, SessionKind } from '../practice/types';

/** Một bài nộp như giáo viên nhìn thấy. */
export interface StoredSubmission {
  id: string;
  studentName: string;
  className: string;
  kind: SessionKind;
  /** Bộ đề mà học sinh đã làm. */
  examId: string;
  questionIds: string[];
  /** Các câu hỏi tương ứng (tra từ bộ đề), theo thứ tự làm bài. */
  questions: Question[];
  answers: AnswerMap;
  submittedAt: string;
  essayScores: EssayScoreMap;
  gradedAt: string | null;
}

/** Tìm bộ đề theo mã. Mặc định chỉ biết đề có sẵn. */
export type ExamResolver = (examId: string) => ExamIndex | undefined;
const builtinOnly: ExamResolver = (id) => (id === BUILTIN_EXAM_ID ? BUILTIN_INDEX : undefined);

/**
 * Hàng gửi lên bảng `submissions`. Không gửi điểm: giáo viên tự chấm lại từ đáp án.
 * Đề có sẵn không gửi `exam_id`, để bài vẫn nộp được khi chưa nâng cấp bảng trên server.
 */
export function sessionToRow(session: Session) {
  return {
    id: session.id,
    student_name: session.student.fullName,
    class_name: session.student.className,
    kind: session.kind,
    ...(session.examId !== BUILTIN_EXAM_ID ? { exam_id: session.examId } : {}),
    question_ids: session.questionIds,
    answers: session.answers,
    submitted_at: new Date(session.submittedAt ?? Date.now()).toISOString(),
  };
}

/** Đọc hàng từ server một cách phòng thủ; trả về null nếu hỏng. */
export function rowToSubmission(raw: unknown, resolve: ExamResolver = builtinOnly): StoredSubmission | null {
  if (raw === null || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.student_name !== 'string' || typeof r.class_name !== 'string') {
    return null;
  }
  if (!Array.isArray(r.question_ids)) return null;

  const examId = typeof r.exam_id === 'string' && r.exam_id !== '' ? r.exam_id : BUILTIN_EXAM_ID;
  const questionById = resolve(examId)?.byId ?? new Map<string, Question>();
  const questionIds = r.question_ids.filter((id): id is string => typeof id === 'string' && questionById.has(id));
  const questions = questionIds.map((id) => questionById.get(id)).filter((q): q is Question => q !== undefined);

  const answers: AnswerMap = {};
  if (r.answers !== null && typeof r.answers === 'object') {
    for (const [id, value] of Object.entries(r.answers as Record<string, unknown>)) {
      const q = questionById.get(id);
      if (q && isValidAnswerShape(q, value)) answers[id] = value as AnswerMap[string];
    }
  }

  const essayScores: EssayScoreMap = {};
  if (r.essay_scores !== null && typeof r.essay_scores === 'object') {
    for (const [id, value] of Object.entries(r.essay_scores as Record<string, unknown>)) {
      if (questionById.get(id)?.type === 'essay' && typeof value === 'number' && Number.isFinite(value)) {
        essayScores[id] = Math.max(0, Math.min(ESSAY_MAX_PER_QUESTION, value));
      }
    }
  }

  return {
    id: r.id,
    studentName: r.student_name,
    className: r.class_name,
    kind: r.kind === 'custom' ? 'custom' : 'all',
    examId,
    questionIds,
    questions,
    answers,
    submittedAt: typeof r.submitted_at === 'string' ? r.submitted_at : '',
    essayScores,
    gradedAt: typeof r.graded_at === 'string' ? r.graded_at : null,
  };
}
