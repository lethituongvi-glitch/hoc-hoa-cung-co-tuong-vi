import { createContext, type Dispatch } from 'react';
import type { Question } from '../questions/types';
import type { PracticeAction } from './reducer';
import type { Session } from './types';

export interface PracticeContextValue {
  session: Session | null;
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
