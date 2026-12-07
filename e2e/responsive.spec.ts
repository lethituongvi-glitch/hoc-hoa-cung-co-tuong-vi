import { expect, test } from '@playwright/test';
import { audit } from './audit';
import { ALL_IDS, seedSession } from './helpers';

/**
 * Kiểm tra responsive: không tràn ngang, chữ >= 14px, nút/ô nhập đủ lớn để chạm.
 * Chỉ ĐỌC giao diện (không đổi chức năng chấm điểm / lưu bài / Supabase).
 * - Tràn ngang → test thất bại.
 * - Chữ nhỏ / vùng chạm nhỏ → in ra để xem (REPORT=1 để in chi tiết).
 */
const SIZES = [
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 900 },
];

function answers() {
  return {
    'I-01': 'B',
    'I-02': 'A',
    'II-01': { a: true, b: false, c: true, d: true },
    'III-02': '0,46',
    'IV-01': 'n = 3 mol …',
  };
}

for (const size of SIZES) {
  test.describe(`responsive ${size.name}px`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test('màn hình bắt đầu + chọn phần/chủ đề', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('heading', { name: /Đề cương Hóa học 12/ }).waitFor();
      let f = await audit(page, `${size.name} bắt đầu`, size.width);
      expect(f.overflow, f.overflow.join('\n')).toEqual([]);
      await page.getByText('Chọn phần/chủ đề').click();
      f = await audit(page, `${size.name} chọn phần`, size.width);
      expect(f.overflow, f.overflow.join('\n')).toEqual([]);
    });

    test('trang làm bài: tất cả 47 câu không tràn ngang', async ({ page }) => {
      test.setTimeout(180_000);
      await seedSession(page, { currentIndex: 0 });
      await page.goto('/');
      await page.getByRole('button', { name: 'Tiếp tục' }).click();
      const bad: string[] = [];
      const small = new Set<string>();
      const targets = new Set<string>();
      for (let i = 0; i < ALL_IDS.length; i++) {
        await page.locator(`[data-question-id="${ALL_IDS[i]}"]`).waitFor();
        const f = await audit(page, `${size.name} ${ALL_IDS[i]}`, size.width);
        f.overflow.forEach((o) => bad.push(`${ALL_IDS[i]}: ${o}`));
        f.smallText.forEach((s) => small.add(s));
        f.smallTargets.forEach((s) => targets.add(s));
        const next = page.getByRole('button', { name: /^Câu sau|Tiếp/ }).first();
        if (i < ALL_IDS.length - 1) await next.click();
      }
      if (process.env.REPORT) {
        console.log(`\n[${size.name} làm bài] chữ nhỏ (${small.size}) / chạm nhỏ (${targets.size})`);
        Array.from(small).slice(0, 10).forEach((s) => console.log('   chữ:', s));
        Array.from(targets).slice(0, 10).forEach((s) => console.log('   chạm:', s));
      }
      expect(bad, bad.join('\n')).toEqual([]);
    });

    test('drawer danh sách câu / nộp bài', async ({ page }) => {
      await seedSession(page, { currentIndex: 2, answers: answers(), flags: ['I-05'] });
      await page.goto('/');
      await page.getByRole('button', { name: 'Tiếp tục' }).click();
      const navBtn = page.getByRole('button', { name: 'Danh sách câu' });
      if (await navBtn.isVisible()) {
        await navBtn.click();
        await page.getByRole('dialog').waitFor();
        const f = await audit(page, `${size.name} drawer`, size.width);
        expect(f.overflow, f.overflow.join('\n')).toEqual([]);
      }
    });

    test('trang kết quả + xem lại', async ({ page }) => {
      await seedSession(page, { status: 'submitted', submittedAt: 2, answers: answers(), flags: ['I-02'] });
      await page.goto('/');
      await page.getByRole('heading', { name: 'Kết quả' }).waitFor();
      let f = await audit(page, `${size.name} kết quả`, size.width);
      expect(f.overflow, f.overflow.join('\n')).toEqual([]);
      await page.getByRole('button', { name: 'Xem lại câu đúng, câu sai' }).click();
      await page.getByText('Chỉ câu sai').click();
      f = await audit(page, `${size.name} xem lại`, size.width);
      expect(f.overflow, f.overflow.join('\n')).toEqual([]);
    });
  });
}
