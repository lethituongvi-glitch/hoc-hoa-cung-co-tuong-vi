import { ChemText } from '../../components/ui/ChemText';
import { SECTION_LABELS, topicLabel, type Question } from '../../features/questions';

function Answer({ q }: { q: Question }) {
  switch (q.type) {
    case 'mcq_single':
      return (
        <ul className="preview-options">
          {q.options.map((o) => (
            <li key={o.key} className={o.key === q.correct ? 'preview-correct' : undefined}>
              <strong>{o.key}.</strong> <ChemText text={o.text} />
              {o.key === q.correct && <span className="visually-hidden"> (đáp án đúng)</span>}
              {o.key === q.correct && <span aria-hidden="true"> ✓</span>}
            </li>
          ))}
        </ul>
      );
    case 'true_false_group':
      return (
        <ul className="preview-options">
          {q.statements.map((s) => (
            <li key={s.key}>
              <strong>{s.key})</strong> <ChemText text={s.text} /> — <strong>{s.correct ? 'Đúng' : 'Sai'}</strong>
            </li>
          ))}
        </ul>
      );
    case 'short_answer':
      return (
        <p>
          Đáp án: <strong>{q.correctDisplay}</strong> {q.unit} (chấp nhận sai lệch ±{String(q.tolerance).replace('.', ',')})
        </p>
      );
    case 'essay':
      return (
        <ul className="preview-options">
          {q.parts.map((p) => (
            <li key={p.key}>
              <strong>{p.key})</strong> <ChemText text={p.prompt} />
              {p.solution && (
                <>
                  <br />
                  <em>Lời giải: </em>
                  <ChemText text={p.solution} />
                </>
              )}
            </li>
          ))}
        </ul>
      );
  }
}

/** Xem trước từng câu kèm đáp án, để giáo viên kiểm tra trước khi lưu. */
export function ExamPreview({ questions }: { questions: Question[] }) {
  return (
    <ol className="exam-preview" aria-label="Xem trước các câu hỏi">
      {questions.map((q) => (
        <li key={q.id} className="exam-preview__item">
          <p className="exam-preview__meta">
            Câu {q.number} · {SECTION_LABELS[q.section]} · {topicLabel(q.topic)}
          </p>
          <p>
            <ChemText text={q.stem} />
          </p>
          {q.table && (
            <div className="table-scroll">
              <table className="submissions-table">
                <thead>
                  <tr>
                    {q.table.headers.map((h, i) => (
                      <th key={i} scope="col">
                        <ChemText text={h} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {q.table.rows.map((r, i) => (
                    <tr key={i}>
                      {r.map((c, j) => (
                        <td key={j}>
                          <ChemText text={c} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Answer q={q} />
          {q.explanation && (
            <p className="exam-preview__explain">
              <em>Lời giải: </em>
              <ChemText text={q.explanation} />
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}
