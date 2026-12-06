import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { ProgressBar } from '../ui/ProgressBar';
import './exam.css';

interface ExamHeaderProps {
  title: string;
  done: number;
  total: number;
  onExit: () => void;
  onOpenNav: () => void;
}

export function ExamHeader({ title, done, total, onExit, onOpenNav }: ExamHeaderProps) {
  return (
    <header className="exam-header">
      <div className="exam-header__inner">
        <Button variant="ghost" onClick={onExit}>
          <Icon name="arrow-left" /> <span className="exam-header__exit">Thoát</span>
        </Button>
        <div className="exam-header__title">
          <p className="exam-header__name">{title}</p>
          <p className="exam-header__progress">
            <span className="exam-header__prefix">Đã làm </span>
            {done}/{total} câu
          </p>
        </div>
        <Button className="exam-header__nav-btn" onClick={onOpenNav}>
          <Icon name="list" /> Danh sách câu
        </Button>
      </div>
      <ProgressBar value={done} max={total} label="Tiến độ làm bài" />
    </header>
  );
}
