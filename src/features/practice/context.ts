import { createContext, type Dispatch } from 'react';
import type { ExamSet } from '../exams/types';
import type { Question } from '../questions/types';
import type { PracticeAction } from './reducer';
import type { Session } from './types';

export interface PracticeContextValue {
  session: Session | null;
  /** Bộ đề của phiên hiện tại (null khi chưa có phiên). */
  exam: ExamSet | null;
  /** Bộ đề đang mở cho học sinh; null khi đang tải hoặc tải lỗi. */
  activeExam: ExamSet | null;
  /** Thông báo khi không tải được bộ đề đang mở. */
  examError: string | null;
  retryExamLoad: () => void;
  /** Danh sách câu của phiên hiện tại, theo thứ tự làm bài. */
  questions: Question[];
  dispatch: Dispatch<PracticeAction>;
  notice: string | null;
  dismissNotice: () => void;
  storageAvailable: boolean;
  /** Gửi lại bài đã nộp lên server khi lần trước lỗi. */
  retrySync: () => void;
}

export const PracticeContext = createContext<PracticeContextValue | null>(null);
