import type { Question } from '../../features/questions/types';
import { SECTION_LABELS } from '../../features/questions/types';
import { isAnswered, type AnswerMap } from '../../lib/answers';
import { Icon } from '../ui/Icon';
import './exam.css';

interface QuestionNavProps {
  questions: Question[];
  answers: AnswerMap;
  flags: string[];
  currentIndex: number;
  onSelect: (index: number) => void;
}

export function QuestionNav({ questions, answers, flags, currentIndex, onSelect }: QuestionNavProps) {
  const sections = [...new Set(questions.map((q) => q.section))];
  return (
    <nav className="qnav" aria-label="Danh sách câu hỏi">
      {sections.map((section) => (
        <div key={section} className="qnav__section">
          <h3>{SECTION_LABELS[section]}</h3>
          <div className="qnav__grid">
            {questions.map((q, index) => {
              if (q.section !== section) return null;
              const done = isAnswered(q, answers[q.id]);
              const flagged = flags.includes(q.id);
              const current = index === currentIndex;
              const status = [done ? 'đã làm' : 'chưa làm', flagged ? 'có gắn cờ' : '']
                .filter(Boolean)
                .join(', ');
              const cls = [
                'qnav__item',
                done ? 'qnav__item--done' : '',
                current ? 'qnav__item--current' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <button
                  key={q.id}
                  type="button"
                  className={cls}
                  onClick={() => onSelect(index)}
                  aria-current={current ? 'step' : undefined}
                  aria-label={`Câu ${q.number} ${section}, ${status}`}
                >
                  {q.number}
                  {flagged && (
                    <span className="qnav__flag">
                      <Icon name="flag" size={12} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <ul className="qnav__legend" aria-label="Chú giải">
        <li>
          <span className="qnav__swatch qnav__swatch--done" /> Đã làm
        </li>
        <li>
          <span className="qnav__swatch" /> Chưa làm
        </li>
        <li>
          <span className="qnav__swatch qnav__swatch--current" /> Đang xem
        </li>
        <li>
          <Icon name="flag" size={14} /> Gắn cờ
        </li>
      </ul>
    </nav>
  );
}
