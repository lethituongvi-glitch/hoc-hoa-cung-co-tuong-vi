import type { Answer } from '../../lib/answers';
import type { Student } from '../../lib/student';
import type { Session, SessionKind, SyncStatus } from './types';

export type PracticeAction =
  | {
      type: 'start';
      id: string;
      examId: string;
      student: Student;
      questionIds: string[];
      kind: SessionKind;
      now: number;
    }
  | { type: 'answer'; id: string; value: Answer }
  | { type: 'toggleFlag'; id: string }
  | { type: 'goTo'; index: number }
  | { type: 'submit'; now: number; upload: boolean }
  | { type: 'setSync'; sync: SyncStatus }
  | { type: 'reset' };

function isEmptyAnswer(value: Answer): boolean {
  if (typeof value === 'string') return value === '';
  return Object.keys(value).length === 0;
}

export function practiceReducer(state: Session | null, action: PracticeAction): Session | null {
  switch (action.type) {
    case 'start':
      return {
        version: 2,
        id: action.id,
        examId: action.examId,
        student: action.student,
        kind: action.kind,
        questionIds: action.questionIds,
        answers: {},
        flags: [],
        currentIndex: 0,
        status: 'in_progress',
        startedAt: action.now,
        sync: 'none',
      };
    case 'reset':
      return null;
    default:
      break;
  }
  if (!state) return state;

  switch (action.type) {
    case 'answer': {
      const answers = { ...state.answers };
      if (isEmptyAnswer(action.value)) delete answers[action.id];
      else answers[action.id] = action.value;
      return { ...state, answers };
    }
    case 'toggleFlag': {
      const flags = state.flags.includes(action.id)
        ? state.flags.filter((id) => id !== action.id)
        : [...state.flags, action.id];
      return { ...state, flags };
    }
    case 'goTo': {
      const max = state.questionIds.length - 1;
      return { ...state, currentIndex: Math.max(0, Math.min(max, action.index)) };
    }
    case 'submit':
      return {
        ...state,
        status: 'submitted',
        submittedAt: action.now,
        sync: action.upload ? 'pending' : 'none',
      };
    case 'setSync':
      return { ...state, sync: action.sync };
    default:
      return state;
  }
}
