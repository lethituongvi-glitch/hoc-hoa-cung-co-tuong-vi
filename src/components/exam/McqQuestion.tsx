import type { McqSingleQuestion, OptionKey } from '../../features/questions/types';
import { ChemText } from '../ui/ChemText';
import { Icon } from '../ui/Icon';
import { useAnswerKeys } from './useAnswerKeys';

interface McqQuestionProps {
  question: McqSingleQuestion;
  value: string | undefined;
  onChange: (key: OptionKey) => void;
  review?: boolean;
}

export function McqQuestion({ question, value, onChange, review = false }: McqQuestionProps) {
  useAnswerKeys((e) => {
    const key = e.key.toUpperCase();
    const option = question.options.find((o) => o.key === key);
    if (option) {
      e.preventDefault();
      onChange(option.key);
    }
  }, !review);

  return (
    <fieldset className="choice-group" disabled={review}>
      <legend className="visually-hidden">Chọn một đáp án cho câu {question.number}</legend>
      {question.options.map((option) => {
        const checked = value === option.key;
        const isCorrect = review && option.key === question.correct;
        const isWrongPick = review && checked && !isCorrect;
        const cls = [
          'choice',
          checked ? 'choice--selected' : '',
          isCorrect ? 'choice--correct' : '',
          isWrongPick ? 'choice--wrong' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <label key={option.key} className={cls}>
            <input
              type="radio"
              className="choice__input"
              name={`q-${question.id}`}
              value={option.key}
              checked={checked}
              onChange={() => onChange(option.key)}
            />
            <span className="choice__key" aria-hidden="true">
              {option.key}
            </span>
            <span className="choice__text">
              <span className="visually-hidden">Phương án {option.key}: </span>
              <ChemText text={option.text} />
            </span>
            {isCorrect && (
              <span className="tag tag--success">
                <Icon name="check" size={16} /> Đáp án đúng
              </span>
            )}
            {isWrongPick && (
              <span className="tag tag--danger">
                <Icon name="cross" size={16} /> Bạn chọn
              </span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}
