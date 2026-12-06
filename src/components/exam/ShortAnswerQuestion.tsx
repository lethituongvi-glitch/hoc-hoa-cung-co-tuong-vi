import { useId } from 'react';
import type { ShortAnswerQuestion as ShortAnswerQuestionType } from '../../features/questions/types';
import { isShortAnswerCorrect, parseDecimal } from '../../lib/answers';
import { ChemText } from '../ui/ChemText';
import { Icon } from '../ui/Icon';

interface ShortAnswerQuestionProps {
  question: ShortAnswerQuestionType;
  value: string | undefined;
  onChange: (raw: string) => void;
  review?: boolean;
}

export function ShortAnswerQuestion({ question, value, onChange, review = false }: ShortAnswerQuestionProps) {
  const inputId = useId();
  const hintId = useId();
  const raw = value ?? '';
  const invalid = raw.trim() !== '' && parseDecimal(raw) === null;
  const ok = review && isShortAnswerCorrect(question, raw);

  return (
    <div className="stack">
      <label htmlFor={inputId} className="field-label">
        Đáp án của bạn (số, đơn vị: {question.unit})
      </label>
      <div className="input-group">
        <input
          id={inputId}
          className={`input${invalid ? ' input--invalid' : ''}`}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="Ví dụ: 0,46"
          value={raw}
          readOnly={review}
          aria-invalid={invalid}
          aria-describedby={hintId}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="input-group__unit">{question.unit}</span>
      </div>
      <p id={hintId} className={invalid ? 'hint hint--error' : 'hint'}>
        {invalid ? (
          <>
            <Icon name="alert" size={16} /> Hãy nhập một số. Có thể dùng dấu phẩy hoặc dấu chấm (0,46 = 0.46).
          </>
        ) : (
          'Có thể nhập dấu phẩy hoặc dấu chấm thập phân.'
        )}
      </p>
      {review && (
        <div className={`verdict ${ok ? 'verdict--ok' : 'verdict--bad'}`}>
          <Icon name={ok ? 'check' : 'cross'} />
          <span>
            {raw.trim() === '' ? 'Bạn chưa trả lời. ' : ok ? 'Chính xác. ' : 'Chưa chính xác. '}
            Đáp án đúng: <strong>{question.correctDisplay}</strong> {question.unit}
          </span>
        </div>
      )}
      {review && (
        <p className="explain">
          <ChemText text={question.explanation} />
        </p>
      )}
    </div>
  );
}
