export type ChemToken = { kind: 'text' | 'sub' | 'sup'; value: string };

/**
 * Tách văn bản thành các đoạn thường / chỉ số dưới / chỉ số trên cho công thức hóa học
 * viết dạng chữ thường, ví dụ "Cu2+" → Cu + sup(2+), "H2O" → H + sub(2) + O.
 * Chỉ tác động lên số hoặc dấu +/− đứng ngay sau chữ cái hoặc dấu ")".
 */
export function tokenizeChem(input: string): ChemToken[] {
  const tokens: ChemToken[] = [];
  const push = (kind: ChemToken['kind'], value: string) => {
    if (value === '') return;
    const last = tokens[tokens.length - 1];
    if (last && last.kind === kind) last.value += value;
    else tokens.push({ kind, value });
  };

  const pattern = /([A-Za-z)])(\d+)([+−])?|([A-Za-z])([+−])/g;
  let cursor = 0;
  for (const m of input.matchAll(pattern)) {
    const start = m.index ?? 0;
    push('text', input.slice(cursor, start));
    if (m[1] !== undefined && m[2] !== undefined) {
      const letter = m[1];
      const digits = m[2];
      const sign = m[3];
      push('text', letter);
      if (sign) {
        if (digits.length === 1) {
          push('sup', digits + sign);
        } else {
          push('sub', digits.slice(0, -1));
          push('sup', digits.slice(-1) + sign);
        }
      } else if (letter === 'm' && input[start - 1] === 'c' && digits === '3') {
        push('sup', digits); // cm3 → cm³
      } else {
        push('sub', digits);
      }
    } else if (m[4] !== undefined && m[5] !== undefined) {
      push('text', m[4]);
      push('sup', m[5]);
    }
    cursor = start + m[0].length;
  }
  push('text', input.slice(cursor));
  return tokens;
}
