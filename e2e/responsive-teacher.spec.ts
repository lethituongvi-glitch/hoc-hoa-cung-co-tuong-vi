import { expect, test, type Page } from '@playwright/test';
import { audit } from './audit';

// Trang giáo viên trên bản build dùng Supabase giả (cổng 4174); mọi request được mock, không chạm dữ liệu thật.
test.use({ baseURL: 'http://localhost:4174' });

const MOCK = 'http://mock.supabase.test';
const json = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

const NAMES = [
  'Lê Thị Tường Vi',
  'Nguyễn Văn An',
  'Trần Thị Hồng Nhung Phương Quỳnh Anh Thư Khánh Linh',
  'Phạm Quốc Bảo',
  'Hoàng Minh Khôi',
  'Đặng Thị Thanh Thảo',
];
const ROWS = NAMES.map((name, i) => ({
  id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa0${i}`,
  student_name: name,
  class_name: i % 2 ? '12A3' : '12A2',
  kind: 'all',
  question_ids: ['I-01', 'I-02', 'II-01', 'III-02', 'IV-01', 'IV-02', 'IV-03', 'IV-04', 'IV-05'],
  answers: {
    'I-01': 'B',
    'I-02': 'A',
    'II-01': { a: true, b: false, c: true, d: false },
    'III-02': '0,46',
    'IV-01': 'n(CH3OH) = 3 mol; n(glycerol) = 1 mol; ' + 'x'.repeat(i === 2 ? 120 : 10),
  },
  submitted_at: `2026-12-07T0${i}:00:00Z`,
  essay_scores: i % 2 ? { 'IV-01': 0.4 } : null,
  graded_at: i % 2 ? '2026-12-07T05:00:00Z' : null,
}));

async function mockAll(page: Page) {
  await page.route(`${MOCK}/**`, async (route) => {
    const req = route.request();
    const url = req.url();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.includes('/auth/v1/token')) {
      return route.fulfill({ status: 200, headers: json, body: JSON.stringify({ access_token: 'tok-123' }) });
    }
    if (url.includes('/rest/v1/submissions')) {
      if (req.method() === 'PATCH') return route.fulfill({ status: 204, headers: cors, body: '' });
      return route.fulfill({ status: 200, headers: json, body: JSON.stringify(ROWS) });
    }
    return route.fulfill({ status: 404, headers: cors, body: '' });
  });
}

for (const size of [
  { name: '375', width: 375, height: 812 },
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 900 },
]) {
  test(`giáo viên: đăng nhập, danh sách, chấm bài (${size.name}px)`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await mockAll(page);
    const check = async (label: string) => {
      const f = await audit(page, `${size.name} ${label}`, size.width);
      expect(f.overflow, `${label}: ${f.overflow.join('\n')}`).toEqual([]);
    };

    await page.goto('/#/giao-vien');
    await page.getByRole('heading', { name: 'Giáo viên đăng nhập' }).waitFor();
    await check('đăng nhập');

    await page.getByLabel('Email').fill('gv@truong.vn');
    await page.getByLabel('Mật khẩu').fill('dung');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByText(/Hiển thị 6\/6 bài nộp/)).toBeVisible();
    await check('danh sách');
    await page.screenshot({ path: `screenshots/${size.name}-teacher-list-long.png`, fullPage: true });

    await page.getByRole('button', { name: 'Chấm bài' }).first().click();
    await page.locator('[data-question-id="IV-01"]').waitFor();
    await check('chấm bài');
    await page.screenshot({ path: `screenshots/${size.name}-teacher-detail.png`, fullPage: true });
  });
}

for (const size of [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: '1280', width: 1280, height: 900 },
]) {
  test(`giáo viên: tab Bộ đề, tải Excel và xem trước (${size.name}px)`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await mockAll(page);
    await page.goto('/#/giao-vien');
    await page.getByLabel('Email').fill('gv@truong.vn');
    await page.getByLabel('Mật khẩu').fill('dung');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await page.getByRole('tab', { name: 'Bộ đề' }).click();
    await page.getByLabel('Chọn file Excel').setInputFiles('public/mau-de-cuong.xlsx');
    await expect(page.getByText('Đọc được 5 câu')).toBeVisible();
    const f = await audit(page, `${size.name} bộ đề`, size.width);
    expect(f.overflow, f.overflow.join('\n')).toEqual([]);
    await page.screenshot({ path: `screenshots/${size.name}-teacher-exams.png`, fullPage: true });
  });
}
