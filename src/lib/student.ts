export interface Student {
  fullName: string;
  className: string;
}

export interface StudentErrors {
  fullName?: string;
  className?: string;
}

/** Gộp khoảng trắng thừa, bỏ khoảng trắng đầu/cuối. */
export function normalizeName(input: string): string {
  return input.trim().replace(/\s+/g, ' ');
}

/** "12 a2" → "12A2" */
export function normalizeClass(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

export function validateStudent(fullName: string, className: string): StudentErrors {
  const errors: StudentErrors = {};
  const name = normalizeName(fullName);
  const words = name === '' ? [] : name.split(' ');
  if (name === '') {
    errors.fullName = 'Vui lòng nhập họ và tên.';
  } else if (words.length < 2) {
    errors.fullName = 'Hãy nhập đầy đủ họ và tên (ít nhất 2 từ), ví dụ: Lê Thị Tường Vi.';
  } else if (!/^[\p{L}\s'.-]+$/u.test(name)) {
    errors.fullName = 'Họ và tên chỉ gồm chữ cái, không dùng số hoặc ký tự đặc biệt.';
  } else if (name.length > 60) {
    errors.fullName = 'Họ và tên quá dài (tối đa 60 ký tự).';
  }

  const cls = normalizeClass(className);
  if (cls === '') {
    errors.className = 'Vui lòng nhập lớp.';
  } else if (!/^\d{1,2}\p{L}[\p{L}\d]{0,9}$/u.test(cls)) {
    errors.className = 'Lớp cần viết dạng như 12A2.';
  }
  return errors;
}

export function hasErrors(errors: StudentErrors): boolean {
  return errors.fullName !== undefined || errors.className !== undefined;
}
