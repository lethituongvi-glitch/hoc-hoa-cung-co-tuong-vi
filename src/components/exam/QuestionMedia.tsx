import type { QuestionFigure, QuestionTable } from '../../features/questions/types';
import { ChemText } from '../ui/ChemText';
import { useFigureSrc } from './useFigureSrc';

export function QuestionTableView({ table }: { table: QuestionTable }) {
  return (
    <div className="media-scroll" tabIndex={0} role="region" aria-label={table.caption ?? 'Bảng số liệu'}>
      <table className="data-table">
        {table.caption && <caption>{table.caption}</caption>}
        <thead>
          <tr>
            {table.headers.map((h) => (
              <th key={h} scope="col">
                <ChemText text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) =>
                j === 0 ? (
                  <th key={j} scope="row">
                    <ChemText text={cell} />
                  </th>
                ) : (
                  <td key={j}>
                    <ChemText text={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function QuestionFigureView({ figure }: { figure: QuestionFigure }) {
  const { src, onError } = useFigureSrc(figure.id);
  return (
    <figure className="figure" data-figure-id={figure.id}>
      {src ? (
        <img
          className="figure__img"
          src={src}
          alt={`${figure.caption} ${figure.description}`}
          onError={onError}
        />
      ) : (
        <div className="figure__placeholder" role="img" aria-label={`Chưa có hình: ${figure.caption}`}>
          <strong>Chưa có hình minh hoạ</strong>
          <span>{figure.description}</span>
        </div>
      )}
      <figcaption>{figure.caption}</figcaption>
    </figure>
  );
}
