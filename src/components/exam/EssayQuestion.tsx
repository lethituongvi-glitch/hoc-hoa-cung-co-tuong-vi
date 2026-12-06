import { useId } from 'react';
import type { EssayQuestion as EssayQuestionType } from '../../features/questions/types';
import { ESSAY_MAX_PER_QUESTION } from '../../lib/scoring';
import { formatNumber } from '../../lib/format';
import { ChemText } from '../ui/ChemText';

interface EssayQuestionProps {
  question: EssayQuestionType;
  value: string | undefined;
  onChange: (text: string) => void;
  review?: boolean;
  /** Điểm giáo viên đã chấm cho câu này (undefined = chưa chấm) */
  essayScore?: number;
}

export function EssayQuestion({
  question,
  value,
  onChange,
  review = false,
  essayScore,
}: EssayQuestionProps) {
  const areaId = useId();
  return (
    <div className="stack">
      <ol className="essay-parts">
        {question.parts.map((p) => (
          <li key={p.key} data-part={p.key}>
            <span className="essay-parts__key">{p.key})</span> <ChemText text={p.prompt} />
          </li>
        ))}
      </ol>

      <label htmlFor={areaId} className="field-label">
        Bài làm (giáo viên sẽ chấm)
      </label>
      <textarea
        id={areaId}
        className="input input--area"
        rows={7}
        placeholder="Viết phương trình, tỉ lệ mol và kết quả kèm đơn vị…"
        value={value ?? ''}
        readOnly={review}
        onChange={(e) => onChange(e.target.value)}
      />

      {review && (
        <>
          <section className="solution" aria-label="Lời giải">
            <h3>Lời giải</h3>
            {question.parts.map((p) => (
              <p key={p.key}>
                <strong>{p.key})</strong> <ChemText text={p.solution} />
              </p>
            ))}
          </section>

          <p className={`verdict ${essayScore === undefined ? 'verdict--pending' : 'verdict--ok'}`}>
            {essayScore === undefined
              ? `Giáo viên sẽ chấm câu này (tối đa ${formatNumber(ESSAY_MAX_PER_QUESTION)} điểm).`
              : `Điểm giáo viên chấm: ${formatNumber(essayScore)}/${formatNumber(ESSAY_MAX_PER_QUESTION)}`}
          </p>
        </>
      )}
    </div>
  );
}
