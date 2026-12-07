import type { Question } from '../questions/types';

/** Mã của bộ đề có sẵn trong mã nguồn (không lưu trên server). */
export const BUILTIN_EXAM_ID = 'builtin';

/** Một bộ đề: tên, năm học và danh sách câu hỏi. */
export interface ExamSet {
  id: string;
  title: string;
  year: string;
  questions: Question[];
}

/** Bộ đề kèm bảng tra câu theo mã (mã câu chỉ duy nhất trong một bộ đề). */
export interface ExamIndex {
  exam: ExamSet;
  byId: ReadonlyMap<string, Question>;
}

/** Bộ đề trên server như giáo viên nhìn thấy. */
export interface ExamRecord {
  exam: ExamSet;
  /** true = đang mở cho học sinh làm bài. */
  isActive: boolean;
  createdAt: string;
}
