import { TOPIC_LABELS } from '../../features/questions/types';
import { formatPercent } from '../../lib/format';
import type { TopicStat } from '../../lib/scoring';
import { Icon } from '../ui/Icon';
import { ProgressBar } from '../ui/ProgressBar';
import './exam.css';

function Level({ accuracy }: { accuracy: number }) {
  if (accuracy < 0.6) {
    return (
      <span className="tag tag--warning">
        <Icon name="alert" size={16} /> Cần ôn thêm
      </span>
    );
  }
  if (accuracy >= 0.8) {
    return (
      <span className="tag tag--success">
        <Icon name="check" size={16} /> Vững
      </span>
    );
  }
  return (
    <span className="tag tag--neutral">
      <Icon name="minus" size={16} /> Trung bình
    </span>
  );
}

export function TopicStats({ stats }: { stats: TopicStat[] }) {
  const sorted = [...stats].sort((a, b) => (a.accuracy ?? 2) - (b.accuracy ?? 2));
  return (
    <ul className="topic-list">
      {sorted.map((s) => (
        <li key={s.topic} className="topic-row" data-topic={s.topic}>
          <span className="topic-row__name">
            {TOPIC_LABELS[s.topic]}{' '}
            <span className="text-muted">
              ({s.graded < s.total ? `${s.total} câu, ${s.total - s.graded} câu chờ giáo viên chấm` : `${s.total} câu`})
            </span>
          </span>
          {s.accuracy === null ? (
            <span className="tag tag--neutral">Chưa có dữ liệu</span>
          ) : (
            <span className="row">
              <strong>{formatPercent(s.accuracy)}</strong>
              <Level accuracy={s.accuracy} />
            </span>
          )}
          <ProgressBar
            value={Math.round((s.accuracy ?? 0) * 100)}
            max={100}
            label={`Độ chính xác chủ đề ${TOPIC_LABELS[s.topic]}`}
          />
        </li>
      ))}
    </ul>
  );
}
