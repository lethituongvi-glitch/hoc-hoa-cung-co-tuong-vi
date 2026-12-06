import { expect, type Page } from '@playwright/test';

export const STORAGE_KEY = 'hoa12-hk1-practice:session:v2';

export const ALL_IDS: string[] = [
  ...Array.from({ length: 30 }, (_, i) => `I-${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 4 }, (_, i) => `II-${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 8 }, (_, i) => `III-${String(i + 1).padStart(2, '0')}`),
  ...Array.from({ length: 5 }, (_, i) => `IV-${String(i + 1).padStart(2, '0')}`),
];

/** Theo dõi lỗi console / lỗi trang; gọi expectNoErrors() ở cuối test. */
/** `ignore`: bỏ qua log mạng của lỗi HTTP mà test cố ý mô phỏng. */
export function trackConsole(page: Page, ignore?: RegExp) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !(ignore && ignore.test(msg.text()))) errors.push(`console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  return { expectNoErrors: () => expect(errors, errors.join('\n')).toEqual([]) };
}

export async function seedSession(page: Page, patch: Record<string, unknown>) {
  const session = {
    version: 2,
    id: '22222222-2222-4222-8222-222222222222',
    student: { fullName: 'Lê Thị Tường Vi', className: '12A2' },
    sync: 'none',
    kind: 'all',
    questionIds: ALL_IDS,
    answers: {},
    flags: [],
    currentIndex: 0,
    status: 'in_progress',
    startedAt: 1,
    ...patch,
  };
  await page.addInitScript(
    ([key, value]) => {
      if (!window.sessionStorage.getItem('seeded')) {
        window.localStorage.setItem(key as string, value as string);
        window.sessionStorage.setItem('seeded', '1');
      }
    },
    [STORAGE_KEY, JSON.stringify(session)],
  );
}

export async function fillStudent(page: Page, name = 'Lê Thị Tường Vi', cls = '12A2') {
  await page.getByLabel('Họ và tên').fill(name);
  await page.getByLabel('Lớp', { exact: true }).fill(cls);
}
