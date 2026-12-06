/** Định dạng số theo kiểu Việt Nam (dấu phẩy thập phân), bỏ số 0 thừa. */
export function formatNumber(value: number, maxFractionDigits = 3): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: maxFractionDigits }).format(value);
}

export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}
