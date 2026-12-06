import { describe, expect, it } from 'vitest';
import { isAnswered, isShortAnswerCorrect, isValidAnswerShape, parseDecimal } from '../src/lib/answers';
import { questionById } from '../src/features/questions';
import type { ShortAnswerQuestion } from '../src/features/questions';

const short = (id: string) => questionById.get(id) as ShortAnswerQuestion;

describe('parseDecimal', () => {
  it('chấp nhận dấu phẩy và dấu chấm như nhau', () => {
    expect(parseDecimal('0,46')).toBe(0.46);
    expect(parseDecimal('0.46')).toBe(0.46);
    expect(parseDecimal(' 1,78 ')).toBe(1.78);
    expect(parseDecimal('2000')).toBe(2000);
    expect(parseDecimal('-0,76')).toBe(-0.76);
    expect(parseDecimal('−0,76')).toBe(-0.76);
  });
  it('từ chối đầu vào không phải số', () => {
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('1,2,3')).toBeNull();
    expect(parseDecimal('1.000,5')).toBeNull();
    expect(parseDecimal('0,4 6x')).toBeNull();
  });
});

describe('short answer – đáp án mẫu của đề cương', () => {
  const samples: [string, string[]][] = [
    ['III-01', ['2000']],
    ['III-02', ['0,46', '0.46']],
    ['III-03', ['7,1', '7.1', '7,10']],
    ['III-04', ['0,1', '0.10']],
    ['III-05', ['1,78', '1.78']],
    ['III-06', ['0,8', '0.80']],
    ['III-07', ['56']],
    ['III-08', ['28']],
  ];
  for (const [id, inputs] of samples) {
    it(`${id} chấp nhận ${inputs.join(' | ')}`, () => {
      for (const input of inputs) expect(isShortAnswerCorrect(short(id), input)).toBe(true);
    });
  }

  it('dung sai: lệch nhỏ vẫn đúng, lệch lớn thì sai', () => {
    expect(isShortAnswerCorrect(short('III-02'), '0,461')).toBe(true);
    expect(isShortAnswerCorrect(short('III-02'), '0,47')).toBe(false);
    expect(isShortAnswerCorrect(short('III-05'), '1,8')).toBe(false);
    expect(isShortAnswerCorrect(short('III-02'), '')).toBe(false);
    expect(isShortAnswerCorrect(short('III-02'), undefined)).toBe(false);
  });
});

describe('isAnswered / isValidAnswerShape', () => {
  it('nhận biết câu đã làm', () => {
    const mcq = questionById.get('I-01')!;
    const tf = questionById.get('II-01')!;
    const essay = questionById.get('IV-01')!;
    expect(isAnswered(mcq, undefined)).toBe(false);
    expect(isAnswered(mcq, 'A')).toBe(true);
    expect(isAnswered(tf, {})).toBe(false);
    expect(isAnswered(tf, { a: false })).toBe(true);
    expect(isAnswered(essay, '   ')).toBe(false);
    expect(isAnswered(essay, 'nháp')).toBe(true);
  });
  it('kiểm tra dạng dữ liệu đọc từ localStorage', () => {
    const mcq = questionById.get('I-01')!;
    const tf = questionById.get('II-01')!;
    expect(isValidAnswerShape(mcq, 'B')).toBe(true);
    expect(isValidAnswerShape(mcq, 'Z')).toBe(false);
    expect(isValidAnswerShape(mcq, { a: true })).toBe(false);
    expect(isValidAnswerShape(tf, { a: true, d: false })).toBe(true);
    expect(isValidAnswerShape(tf, { a: 'yes' })).toBe(false);
    expect(isValidAnswerShape(tf, { z: true })).toBe(false);
    expect(isValidAnswerShape(tf, null)).toBe(false);
  });
});
