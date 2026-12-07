import { expect, test, type Page } from '@playwright/test';
import { fillStudent, trackConsole } from './helpers';

// Chạy trên bản build có VITE_SUPABASE_URL = http://mock.supabase.test (cổng 4174); mọi request được mock.
test.use({ baseURL: 'http://localhost:4174' });

const HTTP_ERROR_LOG = /Failed to load resource: the server responded with a status of (400|409|500)/;
const MOCK = 'http://mock.supabase.test';
const json = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};

async function mockCorsPreflight(page: Page) {
  await page.route(`${MOCK}/**`, async (route) => {
    if (route.request().method() === 'OPTIONS') await route.fulfill({ status: 204, headers: cors });
    else await route.fallback();
  });
  // Mặc định chưa có bộ đề nào được mở: học sinh dùng đề có sẵn, giáo viên thấy danh sách bộ đề rỗng.
  await page.route(`${MOCK}/rest/v1/exam_sets*`, (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fallback()
      : route.fulfill({ status: 200, headers: json, body: '[]' }),
  );
}

async function completeShortExam(page: Page) {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.getByText('Chọn phần/chủ đề').click();
  await page.getByLabel(/Phần I\. Trắc nghiệm nhiều/).uncheck();
  await page.getByLabel(/Phần II\./).uncheck();
  await page.getByLabel(/Phần III\./).uncheck();
  await fillStudent(page);
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await page.getByLabel(/Bài làm/).fill('n = 3 mol');
  await page.getByRole('button', { name: 'Nộp bài' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nộp bài' }).click();
}

test('nộp bài gửi đúng dữ liệu lên server, lỗi thì cho gửi lại', async ({ page }) => {
  const log = trackConsole(page, HTTP_ERROR_LOG);
  await mockCorsPreflight(page);
  const bodies: Record<string, unknown>[] = [];
  let fail = true;
  await page.route(`${MOCK}/rest/v1/submissions*`, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    bodies.push(route.request().postDataJSON() as Record<string, unknown>);
    if (fail) return route.fulfill({ status: 500, headers: cors, body: '' });
    return route.fulfill({ status: 201, headers: cors, body: '' });
  });

  await completeShortExam(page);
  await expect(page.getByRole('alert').filter({ hasText: 'Chưa gửi được bài' })).toBeVisible();

  fail = false;
  await page.getByRole('button', { name: 'Gửi lại' }).click();
  await expect(page.getByText('Bài của bạn đã được gửi cho giáo viên.')).toBeVisible();

  expect(bodies.length).toBe(2);
  const last = bodies[1]!;
  expect(last).toMatchObject({ student_name: 'Lê Thị Tường Vi', class_name: '12A2', kind: 'custom' });
  expect(last.id).toBe(bodies[0]!.id); // gửi lại dùng cùng mã bài
  expect(last.question_ids).toHaveLength(5);
  expect(last).not.toHaveProperty('essay_scores');
  expect((last.answers as Record<string, string>)['IV-01']).toBe('n = 3 mol');

  // Tải lại: trạng thái đã gửi được giữ, không gửi lại
  await page.reload();
  await expect(page.getByText('Bài của bạn đã được gửi cho giáo viên.')).toBeVisible();
  expect(bodies.length).toBe(2);
  log.expectNoErrors();
});

const ROWS = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    student_name: 'Lê Thị Tường Vi',
    class_name: '12A2',
    kind: 'all',
    question_ids: [
      'I-01', 'I-02', 'II-01', 'III-02', 'IV-01', 'IV-02', 'IV-03', 'IV-04', 'IV-05',
    ],
    answers: {
      'I-01': 'B',
      'I-02': 'A',
      'II-01': { a: true, b: false, c: true, d: false },
      'III-02': '0,46',
      'IV-01': 'n(CH3OH) = 3 mol; n(glycerol) = 1 mol',
    },
    submitted_at: '2026-12-07T03:00:00Z',
    essay_scores: null,
    graded_at: null,
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    student_name: 'Nguyễn Văn An',
    class_name: '12A3',
    kind: 'all',
    question_ids: ['I-01', 'IV-01'],
    answers: { 'I-01': 'A' },
    submitted_at: '2026-12-07T04:00:00Z',
    essay_scores: { 'IV-01': 0.4 },
    graded_at: '2026-12-07T05:00:00Z',
  },
];

for (const size of [
  { name: '375', width: 375, height: 812 },
  { name: '1280', width: 1280, height: 900 },
]) {
  test(`giáo viên: đăng nhập, xem danh sách, chấm tự luận (${size.name}px)`, async ({ page }) => {
    const log = trackConsole(page, HTTP_ERROR_LOG);
    await page.setViewportSize({ width: size.width, height: size.height });
    await mockCorsPreflight(page);
    const patches: Record<string, unknown>[] = [];
    let authHeader = '';

    await page.route(`${MOCK}/auth/v1/token*`, (route) => {
      const body = route.request().postDataJSON() as { email: string; password: string };
      if (body.password !== 'dung') return route.fulfill({ status: 400, headers: json, body: '{}' });
      return route.fulfill({ status: 200, headers: json, body: JSON.stringify({ access_token: 'tok-123' }) });
    });
    await page.route(`${MOCK}/rest/v1/submissions*`, (route) => {
      authHeader = route.request().headers()['authorization'] ?? '';
      if (route.request().method() === 'PATCH') {
        patches.push(route.request().postDataJSON() as Record<string, unknown>);
        return route.fulfill({ status: 204, headers: cors, body: '' });
      }
      return route.fulfill({ status: 200, headers: json, body: JSON.stringify(ROWS) });
    });

    await page.goto('/#/giao-vien');
    await page.getByLabel('Email').fill('gv@truong.vn');
    await page.getByLabel('Mật khẩu').fill('sai');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible();

    await page.getByLabel('Mật khẩu').fill('dung');
    await page.getByRole('button', { name: 'Đăng nhập' }).click();

    // Danh sách: tự chấm lại từ đáp án gốc
    await expect(page.getByText('Hiển thị 2/2 bài nộp.')).toBeVisible();
    expect(authHeader).toBe('Bearer tok-123');
    const rowVi = page.getByRole('row', { name: /Lê Thị Tường Vi/ });
    await expect(rowVi).toContainText('Chưa chấm');
    await expect(rowVi).toContainText('0,975/1,075'); // I-01 (0,1) + II-01 đúng 4/4 (0,5) + III-02 (0,375)
    await page.screenshot({ path: `screenshots/${size.name}-teacher-list.png`, fullPage: true });

    await page.getByLabel('Lớp', { exact: true }).selectOption('12A3');
    await expect(page.getByText('Hiển thị 1/2 bài nộp.')).toBeVisible();
    await page.getByLabel('Lớp', { exact: true }).selectOption('');

    // Chấm bài
    await rowVi.getByRole('button', { name: 'Chấm bài' }).click();
    await expect(page.getByRole('heading', { name: 'Lê Thị Tường Vi' })).toBeVisible();
    await expect(page.locator('[data-question-id="IV-01"]')).toContainText('n(CH3OH) = 3 mol');

    await page.getByLabel('Điểm câu 1 (tối đa 0,4)').fill('0,5');
    await page.getByRole('button', { name: 'Lưu điểm tự luận' }).click();
    await expect(page.getByText('Nhập số từ 0 đến 0,4.')).toBeVisible();
    expect(patches).toHaveLength(0);

    await page.getByLabel('Điểm câu 1 (tối đa 0,4)').fill('0,4');
    await page.getByLabel('Điểm câu 2 (tối đa 0,4)').fill('0.35');
    await page.getByLabel('Điểm câu 3 (tối đa 0,4)').fill('0');
    await page.getByLabel('Điểm câu 4 (tối đa 0,4)').fill('0,2');
    await page.getByLabel('Điểm câu 5 (tối đa 0,4)').fill('0,1');
    await page.screenshot({ path: `screenshots/${size.name}-teacher-grade.png`, fullPage: false });
    await page.getByRole('button', { name: 'Lưu điểm tự luận' }).click();
    await expect(page.getByText('Đã lưu điểm tự luận.')).toBeVisible();

    expect(patches).toHaveLength(1);
    expect(patches[0]).toMatchObject({
      essay_scores: { 'IV-01': 0.4, 'IV-02': 0.35, 'IV-03': 0, 'IV-04': 0.2, 'IV-05': 0.1 },
      essay_total: 1.05,
    });
    await expect(page.getByRole('heading', { name: /Tổng điểm: / })).toContainText('/');

    await page.getByRole('button', { name: 'Danh sách bài nộp' }).click();
    await expect(page.getByRole('row', { name: /Lê Thị Tường Vi/ })).toContainText('1,05/2');

    // Đăng xuất xoá token
    await page.getByRole('button', { name: 'Đăng xuất' }).click();
    await expect(page.getByRole('heading', { name: 'Giáo viên đăng nhập' })).toBeVisible();
    log.expectNoErrors();
  });
}

test('server báo trùng mã bài (409) thì coi là đã gửi, không báo lỗi', async ({ page }) => {
  const log = trackConsole(page, HTTP_ERROR_LOG);
  await mockCorsPreflight(page);
  await page.route(`${MOCK}/rest/v1/submissions*`, (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 409, headers: json, body: '{"code":"23505"}' })
      : route.fallback(),
  );
  await completeShortExam(page);
  await expect(page.getByText('Bài của bạn đã được gửi cho giáo viên.')).toBeVisible();
  log.expectNoErrors();
});

test('yêu cầu gửi bài không dùng on_conflict và không gửi Authorization với khóa sb_publishable', async ({ page }) => {
  await mockCorsPreflight(page);
  let url = '';
  let hasAuth = true; // sẽ được ghi đè
  await page.route(`${MOCK}/rest/v1/submissions*`, (route) => {
    if (route.request().method() === 'POST') {
      url = route.request().url();
      hasAuth = 'authorization' in route.request().headers();
      return route.fulfill({ status: 201, headers: cors, body: '' });
    }
    return route.fallback();
  });
  await completeShortExam(page);
  await expect(page.getByText('Bài của bạn đã được gửi cho giáo viên.')).toBeVisible();
  expect(url).toBe(`${MOCK}/rest/v1/submissions`);
  expect(hasAuth).toBe(false); // khóa test "anon-test-key" không phải JWT
});
