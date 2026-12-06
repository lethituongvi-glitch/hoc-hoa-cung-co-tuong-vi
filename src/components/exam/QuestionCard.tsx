import type { Question } from '../../features/questions/types';
import { SECTION_LABELS, TOPIC_LABELS } from '../../features/questions/types';
import type { Answer, TrueFalseAnswer } from '../../lib/answers';
import { Button } from '../ui/Button';
import { ChemText } from '../ui/ChemText';
import { Icon } from '../ui/Icon';
import { EssayQuestion } from './EssayQuestion';
import { McqQuestion } from './McqQuestion';
import { QuestionFigureView, QuestionTableView } from './QuestionMedia';
import { ShortAnswerQuestion } from './ShortAnswerQuestion';
import { TrueFalseQuestion } from './TrueFalseQuestion';
import './exam.css';

interface QuestionCardProps {
  question: Question;
  answer: Answer | undefined;
  onAnswer: (value: Answer) => void;
  flagged?: boolean;
  onToggleFlag?: () => void;
  /** Chế độ xem lại: khoá ô nhập, hiện đáp án đúng và lời giải. */
  review?: boolean;
  essayScore?: number;
}

export function QuestionCard({
  question,
  answer,
  onAnswer,
  flagged = false,
  onToggleFlag,
  review = false,
  essayScore,
}: QuestionCardProps) {
  const asString = typeof answer === 'string' ? answer : undefined;
  const asTf: TrueFalseAnswer | undefined =
    answer !== undefined && typeof answer === 'object' ? answer : undefined;

  return (
    <article className="question" aria-labelledby={`title-${question.id}`} data-question-id={question.id}>
      <header className="question__head">
        <div>
          <h2 id={`title-${question.id}`} className="question__title">
            Câu {question.number}
          </h2>
          <p className="question__meta">
            {SECTION_LABELS[question.section]} · {TOPIC_LABELS[question.topic]}
          </p>
        </div>
        {onToggleFlag && (
          <Button
            variant={flagged ? 'primary' : 'secondary'}
            onClick={onToggleFlag}
            aria-pressed={flagged}
          >
            <Icon name="flag" /> {flagged ? 'Đã gắn cờ' : 'Gắn cờ'}
          </Button>
        )}
      </header>

      <p className="question__stem">
        <ChemText text={question.stem} />
      </p>

      {question.table && <QuestionTableView table={question.table} />}
      {question.figure && <QuestionFigureView figure={question.figure} />}

      <div className="question__body">
        {question.type === 'mcq_single' && (
          <McqQuestion
            question={question}
            value={asString}
            onChange={onAnswer}
            review={review}
          />
        )}
        {question.type === 'true_false_group' && (
          <TrueFalseQuestion
            question={question}
            value={asTf}
            onChange={onAnswer}
            review={review}
          />
        )}
        {question.type === 'short_answer' && (
          <ShortAnswerQuestion
            question={question}
            value={asString}
            onChange={onAnswer}
            review={review}
          />
        )}
        {question.type === 'essay' && (
          <EssayQuestion
            question={question}
            value={asString}
            onChange={onAnswer}
            review={review}
            essayScore={essayScore}
          />
        )}
      </div>

      {review && question.type === 'mcq_single' && (
        <p className="explain">
          <strong>Lời giải: </strong>
          <ChemText text={question.explanation} />
        </p>
      )}
    </article>
  );
}
