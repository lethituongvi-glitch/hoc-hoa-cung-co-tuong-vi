import type { SVGProps } from 'react';

export type IconName =
  | 'check'
  | 'cross'
  | 'flag'
  | 'list'
  | 'arrow-left'
  | 'arrow-right'
  | 'alert'
  | 'close'
  | 'minus';

const PATHS: Record<IconName, string> = {
  check: 'M4 12.5l5 5L20 6.5',
  cross: 'M6 6l12 12M18 6L6 18',
  flag: 'M5 21V4m0 0h12l-2 4 2 4H5',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  'arrow-left': 'M19 12H5m0 0l6-6m-6 6l6 6',
  'arrow-right': 'M5 12h14m0 0l-6-6m6 6l-6 6',
  alert: 'M12 8v5m0 3.5h.01M10.3 3.9L2.5 18a2 2 0 001.7 3h15.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  close: 'M6 6l12 12M18 6L6 18',
  minus: 'M6 12h12',
};

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
}

/** Icon nét đơn giản, trang trí (aria-hidden) – ý nghĩa luôn có chữ đi kèm. */
export function Icon({ name, size = 18, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
