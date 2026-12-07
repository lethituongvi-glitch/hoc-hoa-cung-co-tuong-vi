# Ôn tập Hóa học 12 – Học kì I

Web luyện tập cho đề cương 47 câu. Học sinh nhập họ tên + lớp, làm bài, xem câu đúng/sai và điểm.
Bài nộp được gửi lên Supabase để giáo viên chấm Phần IV (Tự luận) và nhập điểm.

```
npm install
npm run dev        # http://localhost:5173
npm run lint && npm run typecheck && npm run test && npm run build
npm run e2e        # Playwright (có mock Supabase), ảnh chụp 375/768/1280 vào screenshots/
```

## Thang điểm (10 điểm) – `src/lib/scoring.ts`
| Phần | Số câu | Điểm | Cách tính |
|---|---|---|---|
| I | 30 | 3 | 0,1 / câu |
| II | 4 | 2 | theo số ý đúng: 0 / 0,05 / 0,125 / 0,25 / 0,5 mỗi câu (`PART_II_POINTS`) |
| III | 8 | 3 | 0,375 / câu |
| IV | 5 | 2 | giáo viên chấm, tối đa 0,4 / câu (`ESSAY_MAX_PER_QUESTION`) |

## Cấu hình Supabase (một lần)
1. Tạo project miễn phí tại supabase.com.
2. **SQL Editor** → dán toàn bộ `supabase/schema.sql` → Run.
3. **Authentication → Users → Add user**: tạo tài khoản giáo viên (email + mật khẩu).
   **Authentication → Providers → Email**: tắt *Allow new users to sign up* để chỉ giáo viên có tài khoản.
4. **Project Settings → API**: chép *Project URL* và *anon public key* vào file `.env.local` (mẫu: `.env.example`).
5. Chạy lại `npm run dev` (hoặc build lại khi triển khai).

Trang giáo viên: `/#/giao-vien` (đăng nhập → danh sách → chấm tự luận → xuất CSV mở được bằng Excel).

### Bảo mật
- Học sinh dùng khoá `anon`: RLS chỉ cho **thêm** bài mới, không đọc/sửa được bài nào và không tự đặt điểm tự luận.
- Chỉ người đã đăng nhập (giáo viên) mới đọc và nhập điểm.
- Server không lưu điểm do máy học sinh tính; trang giáo viên chấm lại Phần I–III từ đáp án gốc.
- Ai có đường link vẫn có thể gửi bài giả (không có xác thực học sinh). Giáo viên đối chiếu danh sách lớp khi chấm.

## Thêm bộ đề từ file Excel (giáo viên)
Đổi đề cương không cần sửa mã: giáo viên tải file Excel lên trang giáo viên.

**Nâng cấp máy chủ (một lần):** SQL Editor → dán toàn bộ `supabase/exam_sets.sql` → Run. Chưa chạy thì web vẫn dùng đề có sẵn bình thường, chỉ chưa thêm được đề mới.

**Mỗi lần đổi đề:**
1. Trang giáo viên → tab **Bộ đề** → tải *file Excel mẫu* (`public/mau-de-cuong.xlsx`, tạo bằng `node tools/make-template.mjs`).
2. Điền đề vào file mẫu (hoặc nhờ AI chuyển từ PDF/Word, có sẵn câu lệnh trên trang). **Tự đọc lại đáp án** vì AI có thể sai.
3. Chọn file → trang báo lỗi theo sheet/dòng nếu có, rồi cho **xem trước** từng câu kèm đáp án → **Lưu bộ đề**.
4. Bấm **Mở cho học sinh** để học sinh làm bộ đề đó.

Cách hoạt động:
- Mỗi bài nộp ghi bộ đề đã làm (`submissions.exam_id`) nên bài cũ luôn được chấm đúng theo đề cũ. Bộ đề đã có bài nộp hoặc đang mở thì không xóa được.
- Đề có sẵn trong mã nguồn (`src/features/questions/`) luôn dùng được, kể cả khi chưa cấu hình máy chủ.
- Học sinh mất mạng lúc tải đề thì dùng đề mở gần nhất đã lưu trên máy; nếu chưa có thì báo lỗi và cho thử lại (không tự làm nhầm đề).
- Điểm mỗi câu theo loại câu (`src/lib/scoring.ts`), không đổi theo bộ đề.
- Chưa hỗ trợ hình minh họa trong file Excel (mô tả hình bằng chữ trong Đề bài).

## Khác
- Dữ liệu câu hỏi: `src/features/questions/` (trích nguyên văn từ PDF).
- Hình minh hoạ: `public/figures/{figure.id}.png|svg` (thiếu file thì hiện khung placeholder).
- `tools/*.py`: script trích dữ liệu/hình từ PDF (cần PyMuPDF), chỉ dùng khi cập nhật đề.
