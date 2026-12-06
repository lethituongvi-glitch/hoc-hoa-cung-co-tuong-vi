import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import './exam.css';

interface ExamFooterProps {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export function ExamFooter({ index, total, onPrev, onNext, onSubmit }: ExamFooterProps) {
  const isLast = index >= total - 1;
  return (
    <footer className="exam-footer">
      <div className="exam-footer__inner">
        <Button onClick={onPrev} disabled={index === 0}>
          <Icon name="arrow-left" /> Câu trước
        </Button>
        <span className="exam-footer__pos" aria-hidden="true">
          {index + 1}/{total}
        </span>
        <Button onClick={onNext} disabled={isLast}>
          Câu sau <Icon name="arrow-right" />
        </Button>
        <Button variant="primary" className="exam-footer__submit" onClick={onSubmit}>
          Nộp bài
        </Button>
      </div>
    </footer>
  );
}
