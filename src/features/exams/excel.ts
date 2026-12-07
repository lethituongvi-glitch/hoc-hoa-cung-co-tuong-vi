import { parseDecimal } from '../../lib/answers';
import type {
  EssayQuestion,
  McqSingleQuestion,
  OptionKey,
  Question,
  QuestionTable,
  SectionId,
  ShortAnswerQuestion,
  StatementKey,
  TrueFalseGroupQuestion,
} from '../questions/types';
import { sanitizeQuestion } from './sanitize';
import type { ExamSet } from './types';

/** Một ô trong file Excel: chữ, số, đúng/sai, ngày hoặc để trống. */
export type Cell = string | number | boolean | Date | null | undefined;
export interface SheetData {
  sheet: string;
  data: Cell[][];
}

export interface ImportResult {
  /** null khi có lỗi: không cho lưu bộ đề sai. */
  exam: ExamSet | null;
  /** Lỗi bắt buộc sửa trước khi lưu, kèm vị trí (sheet, dòng). */
  errors: string[];
  /** Điều nên xem lại nhưng vẫn lưu được. */
  warnings: string[];
}

const DEFAULT_TOPIC = 'Chưa phân loại';
const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];
const STATEMENT_KEYS: StatementKey[] = ['a', 'b', 'c', 'd'];

/** Bỏ dấu, chữ thường, chỉ giữ chữ và số: "Đề bài" → "debai". */
export function norm(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function cellText(c: Cell): string {
  if (c === null || c === undefined) return '';
  if (typeof c === 'string') return c.trim();
  if (typeof c === 'number') return String(c).replace('.', ',');
  if (typeof c === 'boolean') return c ? 'TRUE' : 'FALSE';
  return '';
}

const SECTION_SHEETS: Record<SectionId, string[]> = {
  I: ['phani', 'i', 'phan1', '1'],
  II: ['phanii', 'ii', 'phan2', '2'],
  III: ['phaniii', 'iii', 'phan3', '3'],
  IV: ['phaniv', 'iv', 'phan4', '4'],
};
const SECTION_NAME: Record<SectionId, string> = { I: 'Phần I', II: 'Phần II', III: 'Phần III', IV: 'Phần IV' };
const INFO_SHEETS = ['thongtin', 'info'];

/** Tên cột chấp nhận được (đã chuẩn hóa) cho từng trường. */
const COLS = {
  number: ['socau', 'cau', 'stt', 'so'],
  topic: ['chude', 'chuyende'],
  stem: ['debai', 'noidung', 'cauhoi'],
  explanation: ['loigiai', 'giaithich', 'loigiaichung'],
  table: ['bang'],
  optA: ['a', 'phuongana', 'dapana'],
  optB: ['b', 'phuonganb', 'dapanb'],
  optC: ['c', 'phuonganc', 'dapanc'],
  optD: ['d', 'phuongand', 'dapand'],
  correct: ['dapan', 'dapandung'],
  stA: ['ya', 'y1'],
  stB: ['yb', 'y2'],
  stC: ['yc', 'y3'],
  stD: ['yd', 'y4'],
  exA: ['giaithichya', 'giaithicha', 'loigiaiya'],
  exB: ['giaithichyb', 'giaithichb', 'loigiaiyb'],
  exC: ['giaithichyc', 'giaithichc', 'loigiaiyc'],
  exD: ['giaithichyd', 'giaithichd', 'loigiaiyd'],
  unit: ['donvi'],
  tolerance: ['saiso', 'saisochophep'],
  qA: ['yeucaua', 'ya', 'caua'],
  solA: ['loigiaia', 'giaia'],
  qB: ['yeucaub', 'yb', 'caub'],
  solB: ['loigiaib', 'giaib'],
} as const;
type ColKey = keyof typeof COLS;

class Reader {
  private readonly index = new Map<string, number>();
  constructor(header: Cell[], wanted: readonly ColKey[]) {
    for (const key of wanted) {
      const idx = header.findIndex((h) => (COLS[key] as readonly string[]).includes(norm(h)));
      if (idx >= 0) this.index.set(key, idx);
    }
  }
  has(key: ColKey): boolean {
    return this.index.has(key);
  }
  get(row: Cell[], key: ColKey): string {
    const idx = this.index.get(key);
    return idx === undefined ? '' : cellText(row[idx]);
  }
  raw(row: Cell[], key: ColKey): Cell {
    const idx = this.index.get(key);
    return idx === undefined ? undefined : row[idx];
  }
  missing(required: readonly ColKey[]): ColKey[] {
    return required.filter((k) => !this.index.has(k));
  }
}

const COLUMN_TITLE: Partial<Record<ColKey, string>> = {
  stem: 'Đề bài',
  optA: 'A',
  optB: 'B',
  optC: 'C',
  optD: 'D',
  correct: 'Đáp án',
  stA: 'Ý a',
  stB: 'Ý b',
  qA: 'Yêu cầu a',
};

function parseTable(text: string): QuestionTable | string | undefined {
  if (text === '') return undefined;
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '');
  const cells = lines.map((l) =>
    l
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim()),
  );
  const headers = cells[0] ?? [];
  const rows = cells.slice(1);
  if (headers.length < 2 || rows.length < 1) return 'Bảng cần ít nhất 1 dòng tiêu đề và 1 dòng dữ liệu, các ô cách nhau bằng dấu |';
  if (rows.some((r) => r.length !== headers.length)) return 'Bảng: mỗi dòng phải có cùng số ô với dòng tiêu đề (các ô cách nhau bằng dấu |)';
  return { headers, rows };
}

function parseTruth(token: string): boolean | null {
  const t = norm(token);
  if (['d', 'dung', 'true', 't', '1'].includes(t)) return true;
  if (['s', 'sai', 'false', 'f', '0'].includes(t)) return false;
  return null;
}

/** Sai số mặc định: nửa đơn vị ở chữ số thập phân cuối của đáp án (0,46 → 0,005; 2000 → 0,5). */
function defaultTolerance(display: string): number {
  const decimals = /[.,](\d+)\s*$/.exec(display.trim())?.[1]?.length ?? 0;
  return 0.5 * 10 ** -decimals;
}

interface Ctx {
  errors: string[];
  warnings: string[];
  where: (row: number) => string;
}

function buildRow(section: SectionId, r: Reader, row: Cell[], rowNo: number, number: number, ctx: Ctx): Question | null {
  const at = ctx.where(rowNo);
  const fail = (msg: string): null => {
    ctx.errors.push(`${at}: ${msg}`);
    return null;
  };
  const stem = r.get(row, 'stem');
  if (stem === '') return fail('thiếu Đề bài.');
  const topicText = r.get(row, 'topic');
  if (topicText === '') ctx.warnings.push(`${at}: chưa có Chủ đề, tạm xếp vào "${DEFAULT_TOPIC}".`);
  const table = parseTable(r.get(row, 'table'));
  if (typeof table === 'string') return fail(table);

  const base = {
    id: `${section}-${String(number).padStart(2, '0')}`,
    section,
    number,
    topic: topicText || DEFAULT_TOPIC,
    stem,
    explanation: r.get(row, 'explanation'),
    ...(table ? { table } : {}),
  };

  if (section === 'I') {
    const opts = (['optA', 'optB', 'optC', 'optD'] as const).map((k) => r.get(row, k));
    const emptyAt = opts.findIndex((o) => o === '');
    if (emptyAt >= 0) return fail(`thiếu phương án ${OPTION_KEYS[emptyAt]}.`);
    const correct = /^[A-D]/i.exec(r.get(row, 'correct'))?.[0]?.toUpperCase() as OptionKey | undefined;
    if (!correct) return fail('thiếu hoặc sai Đáp án (phải là A, B, C hoặc D).');
    const q: McqSingleQuestion = {
      ...base,
      type: 'mcq_single',
      options: opts.map((text, i) => ({ key: OPTION_KEYS[i] as OptionKey, text })),
      correct,
    };
    return q;
  }

  if (section === 'II') {
    const texts = (['stA', 'stB', 'stC', 'stD'] as const).map((k) => r.get(row, k));
    const count = texts.findIndex((t) => t === '') === -1 ? 4 : texts.findIndex((t) => t === '');
    if (texts.slice(count).some((t) => t !== '')) return fail('các ý phải điền liền nhau từ ý a (không để trống ý ở giữa).');
    if (count < 2) return fail('cần ít nhất 2 ý (a, b).');
    const tokens = r.get(row, 'correct').split(/[\s,;/|]+/).filter((t) => t !== '');
    const truths = tokens.map(parseTruth);
    if (truths.length !== count || truths.some((t) => t === null)) {
      return fail(`Đáp án cần ${count} giá trị Đ hoặc S, ví dụ "${Array.from({ length: count }, (_, i) => (i % 2 ? 'S' : 'Đ')).join(' ')}".`);
    }
    const exKeys = ['exA', 'exB', 'exC', 'exD'] as const;
    const q: TrueFalseGroupQuestion = {
      ...base,
      type: 'true_false_group',
      statements: texts.slice(0, count).map((text, i) => ({
        key: STATEMENT_KEYS[i] as StatementKey,
        text,
        correct: truths[i] === true,
        explanation: r.get(row, exKeys[i] as ColKey),
      })),
    };
    return q;
  }

  if (section === 'III') {
    const raw = r.raw(row, 'correct');
    const display = cellText(raw);
    if (display === '') return fail('thiếu Đáp án (một con số).');
    const value = typeof raw === 'number' ? raw : parseDecimal(display);
    if (value === null || !Number.isFinite(value)) return fail(`Đáp án "${display}" không phải là một số.`);
    let tolerance = defaultTolerance(display);
    const tolText = r.get(row, 'tolerance');
    if (tolText !== '') {
      const t = parseDecimal(tolText);
      if (t === null || t < 0) return fail(`Sai số "${tolText}" không phải là số không âm.`);
      tolerance = t;
    }
    const q: ShortAnswerQuestion = {
      ...base,
      type: 'short_answer',
      correct: value,
      correctDisplay: display,
      unit: r.get(row, 'unit'),
      tolerance,
    };
    return q;
  }

  const qa = r.get(row, 'qA');
  if (qa === '') return fail('thiếu "Yêu cầu a".');
  const qb = r.get(row, 'qB');
  const parts: EssayQuestion['parts'] = [{ key: 'a', prompt: qa, solution: r.get(row, 'solA') }];
  if (qb !== '') parts.push({ key: 'b', prompt: qb, solution: r.get(row, 'solB') });
  const q: EssayQuestion = { ...base, type: 'essay', parts };
  return q;
}

const SECTION_COLUMNS: Record<SectionId, { wanted: readonly ColKey[]; required: readonly ColKey[] }> = {
  I: {
    wanted: ['number', 'topic', 'stem', 'explanation', 'table', 'optA', 'optB', 'optC', 'optD', 'correct'],
    required: ['stem', 'optA', 'optB', 'optC', 'optD', 'correct'],
  },
  II: {
    wanted: ['number', 'topic', 'stem', 'explanation', 'table', 'stA', 'stB', 'stC', 'stD', 'correct', 'exA', 'exB', 'exC', 'exD'],
    required: ['stem', 'stA', 'stB', 'correct'],
  },
  III: {
    wanted: ['number', 'topic', 'stem', 'explanation', 'table', 'correct', 'unit', 'tolerance'],
    required: ['stem', 'correct'],
  },
  IV: {
    wanted: ['number', 'topic', 'stem', 'explanation', 'table', 'qA', 'solA', 'qB', 'solB'],
    required: ['stem', 'qA'],
  },
};

/**
 * Chuyển các sheet đọc từ file Excel thành một bộ đề, kèm danh sách lỗi theo sheet và dòng.
 * Hàm thuần (không đọc file) để kiểm thử được; đọc file thật ở parseExamFile.
 */
export function buildExamFromSheets(
  sheets: SheetData[],
  newId: () => string = () => crypto.randomUUID(),
): ImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let title = '';
  let year = '';
  const info = sheets.find((s) => INFO_SHEETS.includes(norm(s.sheet)));
  if (!info) {
    errors.push('Thiếu sheet "Thông tin" (có tên đề ở ô B1).');
  } else {
    for (const row of info.data) {
      const label = norm(row[0]);
      if (['tende', 'ten', 'tieude'].includes(label)) title = cellText(row[1]);
      if (['namhoc', 'nam'].includes(label)) year = cellText(row[1]);
    }
    if (title === '') errors.push('Sheet "Thông tin": thiếu Tên đề (ô B1).');
  }

  const questions: Question[] = [];
  for (const section of ['I', 'II', 'III', 'IV'] as SectionId[]) {
    const sheet = sheets.find((s) => SECTION_SHEETS[section].includes(norm(s.sheet)));
    if (!sheet) {
      warnings.push(`Không có sheet "${SECTION_NAME[section]}" nên đề không có phần này.`);
      continue;
    }
    const { wanted, required } = SECTION_COLUMNS[section];
    const header = sheet.data[0] ?? [];
    const reader = new Reader(header, wanted);
    const lacking = reader.missing(required);
    if (lacking.length > 0) {
      errors.push(`${SECTION_NAME[section]}: thiếu cột ${lacking.map((k) => `"${COLUMN_TITLE[k] ?? k}"`).join(', ')} ở dòng đầu.`);
      continue;
    }
    const ctx: Ctx = { errors, warnings, where: (n) => `${SECTION_NAME[section]}, dòng ${n}` };
    const seen = new Set<number>();
    let auto = 0;
    for (let i = 1; i < sheet.data.length; i++) {
      const row = sheet.data[i] ?? [];
      if (row.every((c) => cellText(c) === '')) continue;
      auto += 1;
      const numText = reader.get(row, 'number');
      const parsed = numText === '' ? auto : Number(numText.replace(',', '.'));
      if (!Number.isInteger(parsed) || parsed < 1) {
        errors.push(`${ctx.where(i + 1)}: Số câu "${numText}" phải là số nguyên dương.`);
        continue;
      }
      if (seen.has(parsed)) {
        errors.push(`${ctx.where(i + 1)}: Số câu ${parsed} bị trùng.`);
        continue;
      }
      seen.add(parsed);
      const q = buildRow(section, reader, row, i + 1, parsed, ctx);
      if (!q) continue;
      const clean = sanitizeQuestion(q);
      if (!clean) {
        errors.push(`${ctx.where(i + 1)}: câu hỏi không hợp lệ.`);
        continue;
      }
      questions.push(clean);
    }
  }

  if (errors.length === 0 && questions.length === 0) errors.push('Không có câu hỏi nào trong file.');
  if (errors.length > 0) return { exam: null, errors, warnings };
  return { exam: { id: newId(), title, year, questions }, errors, warnings };
}

export const MAX_EXCEL_BYTES = 5 * 1024 * 1024;

/** Đọc file .xlsx từ máy giáo viên và kiểm tra. Thư viện đọc Excel chỉ tải khi cần (không làm nặng trang học sinh). */
export async function parseExamFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_EXCEL_BYTES) {
    return { exam: null, errors: ['File quá lớn (tối đa 5 MB).'], warnings: [] };
  }
  try {
    const { default: readExcelFile } = await import('read-excel-file/browser');
    const sheets = (await readExcelFile(file)) as SheetData[];
    return buildExamFromSheets(sheets);
  } catch {
    return {
      exam: null,
      errors: ['Không đọc được file. Hãy chọn file Excel đuôi .xlsx (không dùng .xls hoặc .csv).'],
      warnings: [],
    };
  }
}
