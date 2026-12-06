import { Fragment, useMemo } from 'react';
import { tokenizeChem } from '../../lib/chemFormat';

/** Hiển thị văn bản có công thức hóa học với chỉ số dưới/trên đúng chuẩn. */
export function ChemText({ text }: { text: string }) {
  const tokens = useMemo(() => tokenizeChem(text), [text]);
  return (
    <>
      {tokens.map((t, i) =>
        t.kind === 'sub' ? (
          <sub key={i}>{t.value}</sub>
        ) : t.kind === 'sup' ? (
          <sup key={i}>{t.value}</sup>
        ) : (
          <Fragment key={i}>{t.value}</Fragment>
        ),
      )}
    </>
  );
}
