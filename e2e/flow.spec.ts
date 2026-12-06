import { expect, test } from '@playwright/test';
import { fillStudent, trackConsole } from './helpers';

test('luồng: điền họ tên → làm bài → tải lại còn nguyên → nộp bài → xem kết quả', async ({ page }) => {
  const log = trackConsole(page);
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();

  await expect(page.getByText('Đã chọn 47 câu.')).toBeVisible();

  // Chưa điền thông tin thì không vào được bài
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page.getByText('Vui lòng nhập họ và tên.')).toBeVisible();
  await expect(page.getByText('Vui lòng nhập lớp.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Câu 1', level: 2 })).toHaveCount(0);

  // Họ tên thiếu / lớp sai dạng
  await fillStudent(page, 'Vi', 'A');
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
  await expect(page.getByText(/đầy đủ họ và tên/)).toBeVisible();
  await expect(page.getByText('Lớp cần viết dạng như 12A2.')).toBeVisible();

  await fillStudent(page, 'Lê Thị Tường Vi', '12a2');
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();

  // Câu 1 (I-01): phím B (đáp án đúng)
  await expect(page.getByRole('heading', { name: 'Câu 1', level: 2 })).toBeVisible();
  await page.keyboard.press('b');
  await expect(page.getByRole('radio', { name: /Phương án B/ })).toBeChecked();

  // Câu 2: chọn A (sai), gắn cờ
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('a');
  await page.getByRole('button', { name: 'Gắn cờ' }).click();
  await expect(page.getByRole('button', { name: 'Đã gắn cờ' })).toHaveAttribute('aria-pressed', 'true');

  await page.setViewportSize({ width: 1280, height: 900 });
  const nav = page.getByRole('navigation', { name: 'Danh sách câu hỏi' });
  await nav.getByRole('button', { name: /^Câu 2 III,/ }).click();
  await page.getByLabel(/Đáp án của bạn/).fill('0,46');

  await nav.getByRole('button', { name: /^Câu 1 II,/ }).click();
  await page.keyboard.press('d');
  await page.keyboard.press('s');
  await page.keyboard.press('d');
  await page.keyboard.press('s');
  await expect(page.getByText('Đã làm 4/47 câu')).toBeVisible();

  // Tải lại: tiến độ còn nguyên (không phải nhập lại họ tên để tiếp tục)
  await page.reload();
  await expect(page.getByText('Bạn đã làm 4/47 câu')).toBeVisible();
  await page.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.getByRole('radio', { name: 'Đúng' }).first()).toBeChecked();
  await nav.getByRole('button', { name: /^Câu 2 I,/ }).click();
  await expect(page.getByRole('button', { name: 'Đã gắn cờ' })).toBeVisible();
  await nav.getByRole('button', { name: /^Câu 2 III,/ }).click();
  await expect(page.getByLabel(/Đáp án của bạn/)).toHaveValue('0,46');

  // Nộp bài
  await page.getByRole('button', { name: 'Nộp bài' }).click();
  await expect(page.getByText('43 câu chưa làm')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Nộp bài' }).click();

  await expect(page.getByRole('heading', { name: 'Kết quả' })).toBeVisible();
  await expect(page.getByText('Lê Thị Tường Vi · Lớp 12A2')).toBeVisible();
  await expect(page.locator('[data-section="I"]')).toContainText('0,1/3 điểm');
  await expect(page.locator('[data-section="II"]')).toContainText('0,5/2 điểm');
  await expect(page.locator('[data-section="III"]')).toContainText('0,375/3 điểm');
  await expect(page.locator('[data-section="IV"]')).toContainText('Chờ giáo viên chấm');
  await expect(page.locator('[data-total="sum"]')).toContainText('0,975/10');
  await expect(page.locator('[data-total="essay"]')).toContainText('?/2');
  // Chưa cấu hình server: báo rõ bài chưa được gửi
  await expect(page.getByText('chưa được gửi cho giáo viên')).toBeVisible();

  // Xem lại câu đúng / sai
  await page.getByRole('button', { name: 'Xem lại câu đúng, câu sai' }).click();
  await page.getByText('Chỉ câu gắn cờ').click();
  await expect(page.locator('[data-question-id]')).toHaveCount(1);
  await expect(page.locator('[data-question-id="I-02"]')).toBeVisible();
  await page.getByText('Chỉ câu sai').click();
  await expect(page.locator('[data-question-id="I-01"]')).toHaveCount(0); // câu 1 đúng
  await page.getByText('Tất cả (47)').click();
  await expect(page.locator('[data-question-id="IV-01"]')).toContainText('Giáo viên sẽ chấm câu này');
  await page.getByRole('button', { name: 'Về kết quả' }).click();

  // Làm lại các câu sai
  await page.getByRole('button', { name: /Làm lại các câu sai/ }).click();
  await expect(page.getByText('Làm lại các câu sai').first()).toBeVisible();

  log.expectNoErrors();
});

test('dữ liệu localStorage hỏng: bỏ qua và báo nhẹ nhàng', async ({ page }) => {
  const log = trackConsole(page);
  await page.addInitScript(() => {
    window.localStorage.setItem('hoa12-hk1-practice:session:v2', '{không phải json');
  });
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'không đọc được' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bắt đầu', exact: true })).toBeEnabled();
  log.expectNoErrors();
});

test('chế độ chọn phần/chủ đề lọc đúng số câu', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.getByText('Chọn phần/chủ đề').click();
  await page.getByLabel(/Phần I\. Trắc nghiệm nhiều/).uncheck();
  await page.getByLabel(/Phần II\./).uncheck();
  await page.getByLabel(/Phần IV\./).uncheck();
  await expect(page.getByText('Đã chọn 8 câu.')).toBeVisible();
  await page.getByLabel(/Pin điện và điện hóa/).uncheck();
  await expect(page.getByText('Đã chọn 5 câu.')).toBeVisible();
});

test('trang giáo viên báo chưa cấu hình khi thiếu Supabase', async ({ page }) => {
  await page.goto('/#/giao-vien');
  await expect(page.getByText('Chưa cấu hình máy chủ')).toBeVisible();
});
