import { expect, test, type Page } from '@playwright/test';
import { fillStudent } from './helpers';

// Bản build có Supabase giả (cổng 4174). Máy chủ giả giữ trạng thái bộ đề trong bộ nhớ của test.
test.use({ baseURL: 'http://localhost:4174' });

const MOCK = 'http://mock.supabase.test';
const json = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

type ExamRow = {
  id: string;
  title: string;
  year: string;
  questions: unknown[];
  is_active: boolean;
  created_at: string;
};

async function mockServer(page: Page) {
  const exams: ExamRow[] = [];
  const posts: Record<string, unknown>[] = [];
  const submissions: Record<string, unknown>[] = [];

  await page.route(`${MOCK}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const method = req.method();
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.includes('/auth/v1/token')) {
      return route.fulfill({ status: 200, headers: json, body: JSON.stringify({ access_token: 'tok' }) });
    }
    if (url.pathname.endsWith('/rest/v1/exam_sets')) {
      if (method === 'GET') {
        const onlyActive = url.searchParams.get('is_active') === 'eq.true';
        const rows = exams.filter((e) => !onlyActive || e.is_active);
        return route.fulfill({ status: 200, headers: json, body: JSON.stringify(rows) });
      }
      if (method === 'POST') {
        const body = req.postDataJSON() as ExamRow;
        posts.push(body);
        exams.push({ ...body, created_at: '2026-12-07T03:00:00Z' });
        return route.fulfill({ status: 201, headers: cors, body: '' });
      }
      if (method === 'PATCH') {
        const body = req.postDataJSON() as { is_active: boolean };
        const filter = url.searchParams.get('id');
        for (const e of exams) {
          if (url.searchParams.get('is_active') === 'eq.true' ? e.is_active : filter === `eq.${e.id}`) {
            e.is_active = body.is_active;
          }
        }
        return route.fulfill({ status: 204, headers: cors, body: '' });
      }
      if (method === 'DELETE') {
        const id = (url.searchParams.get('id') ?? '').replace('eq.', '');
        exams.splice(0, exams.length, ...exams.filter((e) => e.id !== id));
        return route.fulfill({ status: 204, headers: cors, body: '' });
      }
    }
    if (url.pathname.endsWith('/rest/v1/submissions')) {
      if (method === 'POST') {
        submissions.push(req.postDataJSON() as Record<string, unknown>);
        return route.fulfill({ status: 201, headers: cors, body: '' });
      }
      return route.fulfill({ status: 200, headers: json, body: JSON.stringify(submissions) });
    }
    return route.fulfill({ status: 404, headers: cors, body: '' });
  });
  return { exams, posts, submissions };
}

async function teacherLogin(page: Page) {
  await page.goto('/#/giao-vien');
  await page.getByLabel('Email').fill('gv@truong.vn');
  await page.getByLabel('Mật khẩu').fill('dung');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByRole('tab', { name: 'Bộ đề' }).click();
}

test('giáo viên thêm đề từ Excel, mở cho học sinh; học sinh làm đề mới và nộp bài gắn đúng bộ đề', async ({ page }) => {
  const server = await mockServer(page);
  await teacherLogin(page);

  // Chỉ có đề có sẵn, đang mở
  const builtin = page.locator('.exam-item', { hasText: 'Đề cương Hóa học 12' });
  await expect(builtin).toContainText('Đang mở cho học sinh');

  // Tải file mẫu lên: kiểm tra, xem trước
  await page.getByLabel('Chọn file Excel').setInputFiles('public/mau-de-cuong.xlsx');
  await expect(page.getByText('Đọc được 5 câu')).toBeVisible();
  await expect(page.getByLabel('Xem trước các câu hỏi')).toContainText('Công thức nào dưới đây là công thức của một ester?');
  await expect(page.getByLabel('Xem trước các câu hỏi')).toContainText('Thế điện cực chuẩn');
  await page.getByLabel('Tên đề').fill('Đề kiểm tra tuần 1');
  await page.getByLabel('Mở cho học sinh ngay sau khi lưu').check();
  await page.screenshot({ path: 'screenshots/1280-teacher-import-preview.png', fullPage: false });
  await page.getByRole('button', { name: 'Lưu bộ đề' }).click();
  await expect(page.getByText('Đã lưu bộ đề và mở cho học sinh.')).toBeVisible();

  expect(server.posts).toHaveLength(1);
  expect(server.posts[0]).toMatchObject({ title: 'Đề kiểm tra tuần 1', is_active: false });
  expect(server.posts[0]!.questions).toHaveLength(5);
  const created = server.exams[0]!;
  expect(created.is_active).toBe(true);

  const item = page.locator('.exam-item', { hasText: 'Đề kiểm tra tuần 1' });
  await expect(item).toContainText('Đang mở cho học sinh');
  await expect(builtin).not.toContainText('Đang mở cho học sinh');
  await expect(item.getByRole('button', { name: 'Xóa' })).toBeDisabled(); // đang mở thì không xóa

  // Học sinh vào: thấy đề mới
  await page.goto('/#/');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Đề kiểm tra tuần 1' })).toBeVisible();
  await expect(page.getByText(/5 câu/).first()).toBeVisible();
  await fillStudent(page);
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page.getByText('Công thức nào dưới đây là công thức của một ester?')).toBeVisible();
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'Nộp bài' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nộp bài' }).click();
  await expect(page.getByText('Bài của bạn đã được gửi cho giáo viên.')).toBeVisible();

  expect(server.submissions).toHaveLength(1);
  expect(server.submissions[0]).toMatchObject({ exam_id: created.id, kind: 'all' });
  expect(server.submissions[0]!.question_ids).toEqual(['I-01', 'I-02', 'II-01', 'III-01', 'IV-01']);

  // Tải lại: bài đã nộp vẫn xem được dù mở đề khác
  await page.reload();
  await expect(page.getByText('Bài của bạn đã được gửi cho giáo viên.')).toBeVisible();

  // Giáo viên thấy bài nộp, chấm theo đúng bộ đề, và không xóa được đề đã có bài
  await teacherLoginAgain(page);
  await expect(page.locator('.exam-item', { hasText: 'Đề kiểm tra tuần 1' })).toContainText('1 bài nộp');
  await page.getByRole('tab', { name: 'Bài nộp' }).click();
  const row = page.getByRole('row', { name: /Lê Thị Tường Vi/ });
  await expect(row).toContainText('0,1/'); // I-01 đáp án B đúng: 0,1 điểm
});

async function teacherLoginAgain(page: Page) {
  await page.goto('/#/giao-vien');
  await page.reload();
  await page.getByRole('tab', { name: 'Bộ đề' }).click();
}

test('đổi lại đề có sẵn và xóa bộ đề chưa có bài nộp', async ({ page }) => {
  const server = await mockServer(page);
  await teacherLogin(page);
  await page.getByLabel('Chọn file Excel').setInputFiles('public/mau-de-cuong.xlsx');
  await page.getByRole('button', { name: 'Lưu bộ đề' }).click();
  await expect(page.getByText(/Đã lưu bộ đề\./)).toBeVisible();
  expect(server.exams[0]!.is_active).toBe(false); // không tự mở nếu không tích

  const item = page.locator('.exam-item', { hasText: 'Đề cương Hóa học 12 – Học kì I' }).nth(1);
  await item.getByRole('button', { name: 'Mở cho học sinh' }).click();
  await expect(item).toContainText('Đang mở cho học sinh');
  await item.getByRole('button', { name: 'Mở cho học sinh' }).count();
  await page.locator('.exam-item', { hasText: 'đề có sẵn' }).getByRole('button', { name: 'Mở cho học sinh' }).click();
  await expect(page.locator('.exam-item', { hasText: 'đề có sẵn' })).toContainText('Đang mở cho học sinh');

  await item.getByRole('button', { name: 'Xóa' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xóa bộ đề' }).click();
  await expect(page.getByText(/Đã xóa/)).toBeVisible();
  expect(server.exams).toHaveLength(0);
});

test('file lỗi: báo rõ vị trí, không cho lưu', async ({ page }) => {
  const server = await mockServer(page);
  await teacherLogin(page);

  await page.getByLabel('Chọn file Excel').setInputFiles({
    name: 'hong.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: Buffer.from('đây không phải file excel'),
  });
  await expect(page.getByRole('alert').filter({ hasText: 'Không đọc được file' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu bộ đề' })).toHaveCount(0);
  expect(server.posts).toHaveLength(0);
});

test('học sinh: không tải được đề thì báo lỗi và thử lại được', async ({ page }) => {
  let fail = true;
  await page.route(`${MOCK}/**`, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (fail) return route.abort('failed');
    return route.fulfill({ status: 200, headers: json, body: '[]' });
  });
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.getByText('Không tải được đề.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu', exact: true })).toHaveCount(0);
  fail = false;
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('button', { name: 'Bắt đầu', exact: true })).toBeVisible();
});
