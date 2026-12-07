import type {
  OptionKey,
  Question,
  QuestionFigure,
  QuestionTable,
  SectionId,
  StatementKey,
} from '../questions/types';
import type { ExamSet } from './types';

const SECTIONS: SectionId[] = ['I', 'II', 'III', 'IV'];
const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];
const STATEMENT_KEYS: StatementKey[] = ['a', 'b', 'c', 'd'];

type Rec = Record<string, unknown>;

const isRec = (v: unknown): v is Rec => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const text = (v: unknown): string | null => {
  const s = str(v);
  return s !== null && s.trim() !== '' ? s : null;
};

function readTable(raw: unknown): QuestionTable | undefined | null {
  if (raw === undefined || raw === null) return undefined;
  if (!isRec(raw) || !Array.isArray(raw.headers) || !Array.isArray(raw.rows)) return null;
  if (!raw.headers.every((h) => typeof h === 'string')) return null;
  const rows: string[][] = [];
  for (const row of raw.rows) {
    if (!Array.isArray(row) || !row.every((c) => typeof c === 'string')) return null;
    rows.push(row as string[]);
  }
  const caption = str(raw.caption);
  return { ...(caption ? { caption } : {}), headers: raw.headers as string[], rows };
}

function readFigure(raw: unknown): QuestionFigure | undefined | null {
  if (raw === undefined || raw === null) return undefined;
  if (!isRec(raw)) return null;
  const id = text(raw.id);
  const caption = str(raw.caption);
  const description = str(raw.description);
  if (id === null || caption === null || description === null) return null;
  return { id, caption, description, assetRequired: true };
}

/**
 * Kiểm tra và làm sạch một câu hỏi (từ server hoặc từ Excel); chỉ giữ các trường đã biết.
 * Trả về null nếu cấu trúc sai (thiếu đáp án, đáp án ngoài A–D, v.v.).
 */
export function sanitizeQuestion(raw: unknown): Question | null {
  if (!isRec(raw)) return null;
  const id = text(raw.id);
  const stem = text(raw.stem);
  const topic = text(raw.topic);
  const explanation = str(raw.explanation) ?? '';
  const number = raw.number;
  if (id === null || stem === null || topic === null) return null;
  if (!SECTIONS.includes(raw.section as SectionId)) return null;
  if (typeof number !== 'number' || !Number.isInteger(number) || number < 1) return null;
  const table = readTable(raw.table);
  const figure = readFigure(raw.figure);
  if (table === null || figure === null) return null;

  const base = {
    id,
    section: raw.section as SectionId,
    number,
    topic,
    stem,
    explanation,
    ...(table ? { table } : {}),
    ...(figure ? { figure } : {}),
  };

  switch (raw.type) {
    case 'mcq_single': {
      if (!Array.isArray(raw.options) || raw.options.length !== 4) return null;
      const options: { key: OptionKey; text: string }[] = [];
      for (const [i, o] of raw.options.entries()) {
        if (!isRec(o) || o.key !== OPTION_KEYS[i]) return null;
        const t = text(o.text);
        if (t === null) return null;
        options.push({ key: OPTION_KEYS[i] as OptionKey, text: t });
      }
      if (!OPTION_KEYS.includes(raw.correct as OptionKey)) return null;
      return { ...base, type: 'mcq_single', options, correct: raw.correct as OptionKey };
    }
    case 'true_false_group': {
      if (!Array.isArray(raw.statements) || raw.statements.length < 2 || raw.statements.length > 4) return null;
      const statements: { key: StatementKey; text: string; correct: boolean; explanation: string }[] = [];
      for (const [i, s] of raw.statements.entries()) {
        if (!isRec(s) || s.key !== STATEMENT_KEYS[i]) return null;
        const t = text(s.text);
        if (t === null || typeof s.correct !== 'boolean') return null;
        statements.push({
          key: STATEMENT_KEYS[i] as StatementKey,
          text: t,
          correct: s.correct,
          explanation: str(s.explanation) ?? '',
        });
      }
      return { ...base, type: 'true_false_group', statements };
    }
    case 'short_answer': {
      const correctDisplay = text(raw.correctDisplay);
      if (typeof raw.correct !== 'number' || !Number.isFinite(raw.correct) || correctDisplay === null) return null;
      if (typeof raw.tolerance !== 'number' || !Number.isFinite(raw.tolerance) || raw.tolerance < 0) return null;
      return {
        ...base,
        type: 'short_answer',
        correct: raw.correct,
        correctDisplay,
        unit: str(raw.unit) ?? '',
        tolerance: raw.tolerance,
      };
    }
    case 'essay': {
      if (!Array.isArray(raw.parts) || raw.parts.length < 1 || raw.parts.length > 2) return null;
      const parts: { key: 'a' | 'b'; prompt: string; solution: string }[] = [];
      for (const [i, p] of raw.parts.entries()) {
        const key = i === 0 ? 'a' : 'b';
        if (!isRec(p) || p.key !== key) return null;
        const prompt = text(p.prompt);
        if (prompt === null) return null;
        parts.push({ key, prompt, solution: str(p.solution) ?? '' });
      }
      return { ...base, type: 'essay', parts };
    }
    default:
      return null;
  }
}

/**
 * Kiểm tra cả bộ đề. Trả về null nếu sai cấu trúc, có câu hỏng hoặc trùng mã câu:
 * bộ đề hỏng thì không dùng, tránh chấm sai.
 */
export function sanitizeExam(raw: unknown): ExamSet | null {
  if (!isRec(raw)) return null;
  const id = text(raw.id);
  const title = text(raw.title);
  if (id === null || title === null || !Array.isArray(raw.questions) || raw.questions.length === 0) return null;
  const questions: Question[] = [];
  const seen = new Set<string>();
  for (const q of raw.questions) {
    const clean = sanitizeQuestion(q);
    if (clean === null || seen.has(clean.id)) return null;
    seen.add(clean.id);
    questions.push(clean);
  }
  return { id, title, year: str(raw.year) ?? '', questions };
}
