export type SectionId = 'I' | 'II' | 'III' | 'IV';

/** Mã chủ đề. Đề có sẵn dùng mã ngắn (xem TOPIC_LABELS); đề nhập từ Excel dùng luôn tên chủ đề. */
export type TopicId = string;

export type QuestionType = 'mcq_single' | 'true_false_group' | 'short_answer' | 'essay';

export interface QuestionTable {
  caption?: string;
  headers: string[];
  rows: string[][];
}

/** Hình minh hoạ cần file ảnh: public/figures/{id}.png hoặc .svg */
export interface QuestionFigure {
  id: string;
  caption: string;
  description: string;
  assetRequired: true;
}

interface QuestionBase {
  id: string;
  section: SectionId;
  /** Số thứ tự câu trong phần (hiển thị "Câu n") */
  number: number;
  topic: TopicId;
  stem: string;
  table?: QuestionTable;
  figure?: QuestionFigure;
  explanation: string;
}

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface McqSingleQuestion extends QuestionBase {
  type: 'mcq_single';
  options: { key: OptionKey; text: string }[];
  correct: OptionKey;
}

export type StatementKey = 'a' | 'b' | 'c' | 'd';

export interface TrueFalseGroupQuestion extends QuestionBase {
  type: 'true_false_group';
  statements: { key: StatementKey; text: string; correct: boolean; explanation: string }[];
}

export interface ShortAnswerQuestion extends QuestionBase {
  type: 'short_answer';
  correct: number;
  /** Chuỗi hiển thị đáp án đúng, ví dụ "0,46" */
  correctDisplay: string;
  unit: string;
  /** Sai số tuyệt đối cho phép khi so sánh */
  tolerance: number;
}

export interface EssayQuestion extends QuestionBase {
  type: 'essay';
  parts: { key: 'a' | 'b'; prompt: string; solution: string }[];
}

export type Question =
  | McqSingleQuestion
  | TrueFalseGroupQuestion
  | ShortAnswerQuestion
  | EssayQuestion;

export const SECTION_LABELS: Record<SectionId, string> = {
  I: 'Phần I. Trắc nghiệm nhiều lựa chọn',
  II: 'Phần II. Trắc nghiệm đúng hoặc sai',
  III: 'Phần III. Trắc nghiệm trả lời ngắn',
  IV: 'Phần IV. Tự luận',
};

export const TOPIC_LABELS: Record<string, string> = {
  'ester-lipid': 'Ester – Lipid',
  carbohydrate: 'Carbohydrate',
  nitrogen: 'Hợp chất chứa nitrogen',
  polymer: 'Polymer và vật liệu',
  electrochem: 'Pin điện và điện hóa',
};

/** Tên hiển thị của chủ đề; chủ đề không có trong bảng nhãn thì dùng chính mã (tên) đó. */
export function topicLabel(topic: TopicId): string {
  return TOPIC_LABELS[topic] ?? topic;
}
