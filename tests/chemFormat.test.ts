import { describe, expect, it } from 'vitest';
import { tokenizeChem } from '../src/lib/chemFormat';

const show = (s: string) =>
  tokenizeChem(s)
    .map((t) => (t.kind === 'text' ? t.value : t.kind === 'sub' ? `_{${t.value}}` : `^{${t.value}}`))
    .join('');

describe('tokenizeChem', () => {
  it('chỉ số dưới', () => {
    expect(show('C6H12O6')).toBe('C_{6}H_{12}O_{6}');
    expect(show('(CH3)3N')).toBe('(CH_{3})_{3}N');
    expect(show('2H2 + O2 → 2H2O')).toBe('2H_{2} + O_{2} → 2H_{2}O');
  });
  it('điện tích ion', () => {
    expect(show('Cu2+ + 2e−')).toBe('Cu^{2+} + 2e^{−}');
    expect(show('Ag+ + e− → Ag')).toBe('Ag^{+} + e^{−} → Ag');
    expect(show('CO32−')).toBe('CO_{3}^{2−}');
    expect(show('C17H35COONa')).toBe('C_{17}H_{35}COONa');
  });
  it('không đụng tới chữ thường, số liệu và đơn vị', () => {
    expect(show('Câu 12: 0,10 mol, 84 000')).toBe('Câu 12: 0,10 mol, 84 000');
    expect(show('Nylon-6,6')).toBe('Nylon-6,6');
    expect(show('(−0,76) V')).toBe('(−0,76) V');
    expect(show('g/cm3')).toBe('g/cm^{3}');
  });
});
