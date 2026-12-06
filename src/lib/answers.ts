import type {
  Question,
  ShortAnswerQuestion,
  StatementKey,
  TrueFalseGroupQuestion,
} from '../features/questions/types';

/** Đáp án đúng/sai theo từng ý a–d (ý chưa chọn thì vắng mặt). */
export type TrueFalseAnswer = Partial<Record<StatementKey, boolean>>;

/** mcq: khoá A–D · short_answer/essay: chuỗi nhập · true_false_group: object. */
export type Answer = string | TrueFalseAnswer;
export type AnswerMap = Record<string, Answer>;

/**
 * Đọc số thập phân từ ô nhập; chấp nhận cả dấu phẩy và dấu chấm (0,46 = 0.46).
 * Trả về null nếu không phải một số hợp lệ.
 */
export function parseDecimal(input: string): number | null {
  const compact = input.trim().replace(/\s+/g, '').replace(/−/g, '-');
  if (compact === '') return null;
  const hasComma = compact.includes(',');
  const hasDot = compact.includes('.');
  if (hasComma && hasDot) return null;
  const normalized = compact.replace(',', '.');
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(normalized)) return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

export function isShortAnswerCorrect(question: ShortAnswerQuestion, answer: unknown): boolean {
  if (typeof answer !== 'string') return false;
  const value = parseDecimal(answer);
  if (value === null) return false;
  // Cộng epsilon nhỏ để tránh sai số dấu phẩy động ở biên dung sai.
  return Math.abs(value - question.correct) <= question.tolerance + 1e-9;
}

export function isMcqCorrect(question: Extract<Question, { type: 'mcq_single' }>, answer: unknown) {
  return typeof answer === 'string' && answer === question.correct;
}

function asTrueFalse(answer: unknown): TrueFalseAnswer {
  return answer !== null && typeof answer === 'object' ? (answer as TrueFalseAnswer) : {};
}

export function countCorrectStatements(question: TrueFalseGroupQuestion, answer: unknown): number {
  const given = asTrueFalse(answer);
  return question.statements.filter((s) => given[s.key] === s.correct).length;
}

export function isAnswered(question: Question, answer: unknown): boolean {
  switch (question.type) {
    case 'mcq_single':
      return typeof answer === 'string' && answer !== '';
    case 'true_false_group': {
      const given = asTrueFalse(answer);
      return question.statements.some((s) => typeof given[s.key] === 'boolean');
    }
    case 'short_answer':
    case 'essay':
      return typeof answer === 'string' && answer.trim() !== '';
  }
}

/** Kiểm tra đáp án đọc từ localStorage có đúng dạng của câu hỏi không. */
export function isValidAnswerShape(question: Question, answer: unknown): boolean {
  switch (question.type) {
    case 'mcq_single':
      return typeof answer === 'string' && question.options.some((o) => o.key === answer);
    case 'short_answer':
    case 'essay':
      return typeof answer === 'string';
    case 'true_false_group': {
      if (answer === null || typeof answer !== 'object' || Array.isArray(answer)) return false;
      const keys = new Set<string>(question.statements.map((s) => s.key));
      return Object.entries(answer).every(([k, v]) => keys.has(k) && typeof v === 'boolean');
    }
  }
}
