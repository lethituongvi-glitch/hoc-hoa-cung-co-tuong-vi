import { useEffect, useState } from 'react';
import { PracticeProvider } from '../features/practice/PracticeProvider';
import { usePractice } from '../features/practice/usePractice';
import { ExamScreen } from './ExamScreen';
import { ResultScreen } from './ResultScreen';
import { ReviewScreen } from './ReviewScreen';
import { StartScreen } from './StartScreen';
import { TeacherApp } from './teacher/TeacherApp';

type Screen = 'start' | 'exam' | 'result' | 'review';

function Router() {
  const { session } = usePractice();
  const [screen, setScreen] = useState<Screen>(session?.status === 'submitted' ? 'result' : 'start');

  // Màn hình hợp lệ theo trạng thái phiên (không hiện kết quả khi chưa nộp, v.v.)
  let effective: Screen = screen;
  if (!session) effective = 'start';
  else if (session.status === 'submitted' && screen === 'exam') effective = 'result';
  else if (session.status === 'in_progress' && (screen === 'result' || screen === 'review')) {
    effective = 'exam';
  }

  switch (effective) {
    case 'exam':
      return <ExamScreen onExit={() => setScreen('start')} />;
    case 'result':
      return (
        <ResultScreen
          onReview={() => setScreen('review')}
          onHome={() => setScreen('start')}
          onRetryStarted={() => setScreen('exam')}
        />
      );
    case 'review':
      return <ReviewScreen onBack={() => setScreen('result')} />;
    default:
      return (
        <StartScreen
          onStarted={() => setScreen('exam')}
          onResume={() => setScreen('exam')}
          onViewResult={() => setScreen('result')}
        />
      );
  }
}

const TEACHER_HASH = '#/giao-vien';

export function App() {
  const [isTeacher, setIsTeacher] = useState(() => window.location.hash === TEACHER_HASH);
  useEffect(() => {
    const onHash = () => setIsTeacher(window.location.hash === TEACHER_HASH);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  return (
    <>
      <a className="skip-link" href="#main">
        Bỏ qua tới nội dung chính
      </a>
      {isTeacher ? (
        <TeacherApp />
      ) : (
        <PracticeProvider>
          <Router />
        </PracticeProvider>
      )}
    </>
  );
}
