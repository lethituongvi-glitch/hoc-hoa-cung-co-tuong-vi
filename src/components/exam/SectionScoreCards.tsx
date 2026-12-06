import type { SectionId } from '../../features/questions/types';
import { formatNumber } from '../../lib/format';
import type { SectionScore } from '../../lib/scoring';
import './exam.css';

const SHORT_TITLES: Record<SectionId, string> = {
  I: 'Phần I · Nhiều lựa chọn',
  II: 'Phần II · Đúng/Sai',
  III: 'Phần III · Trả lời ngắn',
  IV: 'Phần IV · Tự luận',
};

function Tile({ score }: { score: SectionScore }) {
  const points = `${formatNumber(score.earned)}/${formatNumber(score.max)} điểm`;
  let sub: string;
  switch (score.section) {
    case 'II':
      sub = `${score.correct}/${score.total} câu đúng cả 4 ý`;
      break;
    case 'IV':
      sub =
        score.pending === score.total
          ? 'Chờ giáo viên chấm'
          : score.pending > 0
            ? `Giáo viên đã chấm ${score.total - score.pending}/${score.total} câu`
            : 'Giáo viên đã chấm xong';
      break;
    default:
      sub = `${score.correct}/${score.total} câu đúng`;
  }
  return (
    <div className="score-tile" data-section={score.section}>
      <span className="score-tile__label">{SHORT_TITLES[score.section]}</span>
      <span className="score-tile__value">{score.section === 'IV' && score.pending === score.total ? `?/${formatNumber(score.max)} điểm` : points}</span>
      <span className="score-tile__sub">{sub}</span>
    </div>
  );
}

export function SectionScoreCards({ sections }: { sections: Partial<Record<SectionId, SectionScore>> }) {
  const list = (['I', 'II', 'III', 'IV'] as const)
    .map((id) => sections[id])
    .filter((s): s is SectionScore => s !== undefined);
  return (
    <div className="score-grid">
      {list.map((s) => (
        <Tile key={s.section} score={s} />
      ))}
    </div>
  );
}
