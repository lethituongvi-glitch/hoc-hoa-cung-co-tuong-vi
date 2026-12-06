import { useContext } from 'react';
import { PracticeContext, type PracticeContextValue } from './context';

export function usePractice(): PracticeContextValue {
  const ctx = useContext(PracticeContext);
  if (!ctx) throw new Error('usePractice phải được dùng bên trong <PracticeProvider>');
  return ctx;
}
