import { useState } from 'react';

const EXTENSIONS = ['png', 'svg'] as const;

/**
 * Tìm ảnh public/figures/{id}.png rồi .svg. Trả về src hiện tại (hoặc null nếu chưa có ảnh)
 * và hàm onError để chuyển sang định dạng kế tiếp.
 */
export function useFigureSrc(figureId: string) {
  const [attempt, setAttempt] = useState(0);
  const ext = EXTENSIONS[attempt];
  const src = ext ? `${import.meta.env.BASE_URL}figures/${figureId}.${ext}` : null;
  return { src, onError: () => setAttempt((n) => n + 1) };
}
