import { test, type Page } from '@playwright/test';
import { ALL_IDS, seedSession, trackConsole } from './helpers';

const SIZES = [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 900 },
];

const QUESTION_SHOTS = [
  { id: 'I-01', label: 'mcq' },
  { id: 'I-02', label: 'mcq-figure' },
  { id: 'I-28', label: 'mcq-table' },
  { id: 'II-01', label: 'tf-table' },
  { id: 'II-02', label: 'tf-figure' },
  { id: 'III-02', label: 'short' },
  { id: 'IV-01', label: 'essay' },
];

function answersForResult() {
  return {
    'I-01': 'B',
    'I-02': 'A',
    'I-03': 'B',
    'II-01': { a: true, b: false, c: true, d: true },
    'II-02': { a: true, b: false },
    'III-02': '0,46',
    'III-05': '1.87',
    'IV-01': 'n = 3 mol …',
  };
}

async function shot(page: Page, name: string, fullPage = true) {
  await page.screenshot({ path: `screenshots/${name}.png`, fullPage });
}

for (const size of SIZES) {
  test.describe(`viewport ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('màn hình bắt đầu', async ({ page }) => {
      const log = trackConsole(page);
      await page.goto('/');
      await page.getByRole('heading', { name: /Đề cương Hóa học 12/ }).waitFor();
      await shot(page, `${size.name}-start`);
      log.expectNoErrors();
    });

    for (const q of QUESTION_SHOTS) {
      test(`câu ${q.id} (${q.label})`, async ({ page }) => {
        const log = trackConsole(page);
        await seedSession(page, { currentIndex: ALL_IDS.indexOf(q.id) });
        await page.goto('/');
        await page.getByRole('button', { name: 'Tiếp tục' }).click();
        await page.locator(`[data-question-id="${q.id}"]`).waitFor();
        await shot(page, `${size.name}-question-${q.label}`);
        log.expectNoErrors();
      });
    }

    if (size.name === '375') {
      test('drawer điều hướng câu (mobile)', async ({ page }) => {
        const log = trackConsole(page);
        await seedSession(page, { currentIndex: 2, answers: answersForResult(), flags: ['I-05'] });
        await page.goto('/');
        await page.getByRole('button', { name: 'Tiếp tục' }).click();
        await page.getByRole('button', { name: 'Danh sách câu' }).click();
        await page.getByRole('dialog').waitFor();
        await shot(page, `${size.name}-nav-drawer`, false);
        log.expectNoErrors();
      });
    }

    test('màn hình kết quả', async ({ page }) => {
      const log = trackConsole(page);
      await seedSession(page, {
        status: 'submitted',
        submittedAt: 2,
        answers: answersForResult(),
      });
      await page.goto('/');
      await page.getByRole('heading', { name: 'Kết quả' }).waitFor();
      await shot(page, `${size.name}-result`);
      log.expectNoErrors();
    });

    test('xem lại bài làm', async ({ page }) => {
      const log = trackConsole(page);
      await seedSession(page, {
        status: 'submitted',
        submittedAt: 2,
        answers: answersForResult(),
        flags: ['I-02'],
      });
      await page.goto('/');
      await page.getByRole('button', { name: 'Xem lại câu đúng, câu sai' }).click();
      await page.getByText('Chỉ câu sai').click();
      await page.locator('[data-question-id="II-02"]').scrollIntoViewIfNeeded();
      await shot(page, `${size.name}-review`, false);
      log.expectNoErrors();
    });
  });
}
