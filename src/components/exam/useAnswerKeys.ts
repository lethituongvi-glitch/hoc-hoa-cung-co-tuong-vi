import { useEffect, useRef } from 'react';

/** Trả về true nếu sự kiện bàn phím đang nhắm vào ô nhập liệu hoặc có hộp thoại mở. */
export function isTypingContext(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  if (target) {
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
      return true;
    }
  }
  return document.querySelector('dialog[open]') !== null;
}

/** Đăng ký phím tắt cấp trang; bỏ qua khi đang gõ hoặc có phím bổ trợ. */
export function useAnswerKeys(handler: (event: KeyboardEvent) => void, enabled = true) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    if (!enabled) return;
    const listener = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingContext(event)) return;
      ref.current(event);
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [enabled]);
}
