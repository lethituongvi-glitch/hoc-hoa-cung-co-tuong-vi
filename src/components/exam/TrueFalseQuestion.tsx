import { useState } from 'react';
import type { TrueFalseGroupQuestion } from '../../features/questions/types';
import type { TrueFalseAnswer } from '../../lib/answers';
import { ChemText } from '../ui/ChemText';
import { Icon } from '../ui/Icon';
import { useAnswerKeys } from './useAnswerKeys';

interface TrueFalseQuestionProps {
  question: TrueFalseGroupQuestion;
  value: TrueFalseAnswer | undefined;
  onChange: (next: TrueFalseAnswer) => void;
  review?: boolean;
}

export function TrueFalseQuestion({ question, value, onChange, review = false }: TrueFalseQuestionProps) {
  const current: TrueFalseAnswer = value ?? {};
  const firstOpen = question.statements.findIndex((s) => typeof current[s.key] !== 'boolean');
  const [active, setActive] = useState(firstOpen === -1 ? 0 : firstOpen);

  const setStatement = (index: number, answer: boolean) => {
    const statement = question.statements[index];
    if (!statement) return;
    onChange({ ...current, [statement.key]: answer });
    setActive(Math.min(index + 1, question.statements.length - 1));
  };

  // Đ/S (hoặc D/S) trả lời ý đang được tô khung rồi chuyển sang ý kế tiếp.
  useAnswerKeys((e) => {
    const key = e.key.toLowerCase();
    if (key === 'đ' || key === 'd') {
      e.preventDefault();
      setStatement(active, true);
    } else if (key === 's') {
      e.preventDefault();
      setStatement(active, false);
    }
  }, !review);

  return (
    <div className="tf-list">
      {question.statements.map((s, index) => {
        const given = current[s.key];
        const isOk = review && given === s.correct;
        const isActive = !review && index === active;
        return (
          <fieldset
            key={s.key}
            className={`tf-item${isActive ? ' tf-item--active' : ''}`}
            disabled={review}
          >
            <legend className="tf-item__text">
              <span className="tf-item__key">{s.key})</span> <ChemText text={s.text} />
            </legend>
            <div className="tf-item__options">
              {([true, false] as const).map((option) => {
                const label = option ? 'Đúng' : 'Sai';
                const checked = given === option;
                const markCorrect = review && s.correct === option;
                const markWrong = review && checked && !markCorrect;
                const cls = [
                  'pill',
                  checked ? 'pill--selected' : '',
                  markCorrect ? 'pill--correct' : '',
                  markWrong ? 'pill--wrong' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <label key={label} className={cls}>
                    <input
                      type="radio"
                      className="choice__input"
                      name={`q-${question.id}-${s.key}`}
                      checked={checked}
                      onChange={() => {
                        onChange({ ...current, [s.key]: option });
                        setActive(index);
                      }}
                    />
                    {markCorrect && <Icon name="check" size={16} />}
                    {markWrong && <Icon name="cross" size={16} />}
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
            {review && (
              <p className={`tf-item__explain ${isOk ? 'is-ok' : 'is-bad'}`}>
                <strong>
                  {given === undefined ? 'Bạn chưa chọn. ' : isOk ? 'Bạn trả lời đúng. ' : 'Bạn trả lời sai. '}
                </strong>
                <ChemText text={s.explanation} />
              </p>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
