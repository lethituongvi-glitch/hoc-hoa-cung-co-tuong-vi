import { describe, expect, it } from 'vitest';
import {
  ESSAY_MAX_PER_QUESTION,
  PART_II_POINTS,
  clampEssayScore,
  partIIPoints,
  scoreQuestion,
  scoreSession,
} from '../src/lib/scoring';
import { allQuestions, questionById } from '../src/features/questions';
import type { TrueFalseGroupQuestion } from '../src/features/questions';
import type { AnswerMap, TrueFalseAnswer } from '../src/lib/answers';

const tf = questionById.get('II-02') as TrueFalseGroupQuestion;

function tfWithCorrect(n: number): TrueFalseAnswer {
  const answer: TrueFalseAnswer = {};
  tf.statements.forEach((s, i) => {
    answer[s.key] = i < n ? s.correct : !s.correct;
  });
  return answer;
}

function perfectAnswers(): AnswerMap {
  const answers: AnswerMap = {};
  for (const q of allQuestions) {
    if (q.type === 'mcq_single') answers[q.id] = q.correct;
    else if (q.type === 'short_answer') answers[q.id] = q.correctDisplay;
    else if (q.type === 'true_false_group')
      answers[q.id] = Object.fromEntries(q.statements.map((x) => [x.key, x.correct]));
  }
  return answers;
}

describe('Phần II – điểm theo số ý đúng (2 điểm / 4 câu)', () => {
  it('cấu hình mặc định 0 / 0,05 / 0,125 / 0,25 / 0,5', () => {
    expect(PART_II_POINTS).toEqual([0, 0.05, 0.125, 0.25, 0.5]);
  });
  for (const [n, points] of [[0, 0], [1, 0.05], [2, 0.125], [3, 0.25], [4, 0.5]] as const) {
    it(`${n} ý đúng → ${points} điểm`, () => {
      const result = scoreQuestion(tf, { [tf.id]: tfWithCorrect(n) });
      expect(result.correctCount).toBe(n);
      expect(result.earned).toBeCloseTo(points, 10);
      expect(result.max).toBe(0.5);
      expect(result.isWrong).toBe(n < 4);
      expect(partIIPoints(n)).toBe(points);
    });
  }
  it('bỏ trống ý nào thì ý đó không được tính đúng', () => {
    const first = tf.statements[0]!;
    const result = scoreQuestion(tf, { [tf.id]: { [first.key]: first.correct } });
    expect(result.correctCount).toBe(1);
    expect(result.answered).toBe(true);
  });
});

describe('Phần I & III', () => {
  it('trắc nghiệm: 0,1 điểm / câu', () => {
    const q = questionById.get('I-03')!; // đáp án B
    expect(scoreQuestion(q, { 'I-03': 'B' }).earned).toBe(0.1);
    expect(scoreQuestion(q, { 'I-03': 'A' }).earned).toBe(0);
    const blank = scoreQuestion(q, {});
    expect(blank).toMatchObject({ earned: 0, answered: false, isWrong: true });
  });
  it('trả lời ngắn: 0,375 điểm / câu; dấu phẩy = dấu chấm', () => {
    expect(scoreQuestion(questionById.get('III-02')!, { 'III-02': '0,46' }).earned).toBe(0.375);
    expect(scoreQuestion(questionById.get('III-02')!, { 'III-02': '0.46' }).earned).toBe(0.375);
    expect(scoreQuestion(questionById.get('III-05')!, { 'III-05': '1,78' }).earned).toBe(0.375);
    expect(scoreQuestion(questionById.get('III-05')!, { 'III-05': '1,87' }).earned).toBe(0);
  });
});

describe('Phần IV – giáo viên chấm (2 điểm / 5 câu)', () => {
  const q = questionById.get('IV-01')!;
  it('chưa chấm: earned 0, graded=false, ratio=null, không tính là sai', () => {
    const r = scoreQuestion(q, { 'IV-01': 'nháp' });
    expect(r).toMatchObject({ graded: false, ratio: null, earned: 0, max: 0.4, isWrong: false });
  });
  it('đã chấm: điểm tối đa 0,4; thiếu điểm thì là câu sai', () => {
    expect(scoreQuestion(q, {}, { 'IV-01': 0.4 })).toMatchObject({ graded: true, earned: 0.4, isWrong: false });
    expect(scoreQuestion(q, {}, { 'IV-01': 0.25 })).toMatchObject({ earned: 0.25, isWrong: true });
    expect(scoreQuestion(q, {}, { 'IV-01': 0 })).toMatchObject({ graded: true, earned: 0, isWrong: true });
  });
  it('điểm vượt trần bị kẹp về 0,4', () => {
    expect(scoreQuestion(q, {}, { 'IV-01': 9 }).earned).toBe(ESSAY_MAX_PER_QUESTION);
  });
  it('clampEssayScore từ chối giá trị ngoài khoảng', () => {
    expect(clampEssayScore(0.3)).toBe(0.3);
    expect(clampEssayScore(0.4)).toBe(0.4);
    expect(clampEssayScore(0.41)).toBeNull();
    expect(clampEssayScore(-0.1)).toBeNull();
    expect(clampEssayScore(Number.NaN)).toBeNull();
  });
});

describe('scoreSession – thang 10', () => {
  it('đề cương có 30 + 4 + 8 + 5 = 47 câu, tối đa 10 điểm', () => {
    expect(allQuestions).toHaveLength(47);
    const s = scoreSession(allQuestions, {});
    expect(s.sections.I).toMatchObject({ total: 30, max: 3 });
    expect(s.sections.II).toMatchObject({ total: 4, max: 2 });
    expect(s.sections.III).toMatchObject({ total: 8, max: 3 });
    expect(s.sections.IV).toMatchObject({ total: 5, max: 2, pending: 5 });
    expect(s.totals).toMatchObject({ autoMax: 8, essayMax: 2, max: 10, total: 0, essayPending: 5 });
  });

  it('làm đúng hết trắc nghiệm, chưa chấm tự luận → 8/10 tạm tính', () => {
    const s = scoreSession(allQuestions, perfectAnswers());
    expect(s.sections.I).toMatchObject({ correct: 30, earned: 3 });
    expect(s.sections.II).toMatchObject({ correct: 4, earned: 2 });
    expect(s.sections.III).toMatchObject({ correct: 8, earned: 3 });
    expect(s.totals).toMatchObject({ autoEarned: 8, essayEarned: 0, total: 8, essayPending: 5 });
  });

  it('giáo viên chấm đủ 5 câu → tổng cộng điểm tự luận', () => {
    const essay = { 'IV-01': 0.4, 'IV-02': 0.4, 'IV-03': 0.3, 'IV-04': 0.2, 'IV-05': 0 };
    const s = scoreSession(allQuestions, perfectAnswers(), essay);
    expect(s.totals.essayEarned).toBe(1.3);
    expect(s.totals.total).toBe(9.3);
    expect(s.totals.essayPending).toBe(0);
    expect(s.results.filter((r) => r.isWrong).map((r) => r.id)).toEqual(['IV-03', 'IV-04', 'IV-05']);
  });

  it('thống kê theo chủ đề', () => {
    const s = scoreSession([questionById.get('I-01')!, questionById.get('I-04')!], { 'I-01': 'B', 'I-04': 'D' });
    expect(s.topics.find((t) => t.topic === 'ester-lipid')).toMatchObject({ graded: 2, total: 2, accuracy: 0.5 });
  });
});
