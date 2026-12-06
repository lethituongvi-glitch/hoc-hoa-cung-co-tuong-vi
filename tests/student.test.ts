import { describe, expect, it } from 'vitest';
import { hasErrors, normalizeClass, normalizeName, validateStudent } from '../src/lib/student';

describe('validateStudent', () => {
  it('chấp nhận ví dụ của giáo viên', () => {
    expect(hasErrors(validateStudent('Lê Thị Tường Vi', '12A2'))).toBe(false);
    expect(hasErrors(validateStudent('  Nguyễn   Văn  An ', '12 a2'))).toBe(false);
    expect(hasErrors(validateStudent("Trần Thị O'Neil-Hà", '10CNTT1'))).toBe(false);
  });
  it('bắt buộc họ và tên đầy đủ', () => {
    expect(validateStudent('', '12A2').fullName).toMatch(/nhập/);
    expect(validateStudent('Vi', '12A2').fullName).toMatch(/đầy đủ/);
    expect(validateStudent('Vi 12', '12A2').fullName).toMatch(/chữ cái/);
    expect(validateStudent('a '.repeat(40), '12A2').fullName).toMatch(/quá dài/);
  });
  it('bắt buộc lớp đúng dạng', () => {
    expect(validateStudent('Lê Thị Vi', '').className).toMatch(/nhập/);
    expect(validateStudent('Lê Thị Vi', 'A2').className).toMatch(/12A2/);
    expect(validateStudent('Lê Thị Vi', '12').className).toMatch(/12A2/);
  });
  it('chuẩn hoá', () => {
    expect(normalizeName('  Lê   Thị  Vi ')).toBe('Lê Thị Vi');
    expect(normalizeClass(' 12 a2 ')).toBe('12A2');
  });
});
