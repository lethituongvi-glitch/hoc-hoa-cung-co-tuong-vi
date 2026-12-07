import { EXAM_TITLE, EXAM_YEAR, allQuestions } from '../questions';
import { BUILTIN_EXAM_ID, type ExamSet } from './types';

/** Đề cương có sẵn trong mã nguồn. Luôn dùng được, kể cả khi chưa cấu hình máy chủ. */
export const BUILTIN_EXAM: ExamSet = {
  id: BUILTIN_EXAM_ID,
  title: EXAM_TITLE,
  year: EXAM_YEAR,
  questions: allQuestions,
};
