-- Nâng cấp để giáo viên thêm bộ đề từ file Excel.
-- Chạy file này trong Supabase → SQL Editor (một lần, sau khi đã chạy schema.sql). Chạy lại nhiều lần cũng không sao.
-- Trước khi chạy, bài nộp và đề có sẵn vẫn hoạt động bình thường; chưa chạy thì chỉ chưa thêm được bộ đề mới.

create table if not exists public.exam_sets (
  id          uuid primary key,
  title       text        not null check (char_length(title) between 1 and 200),
  year        text        not null default '' check (char_length(year) <= 50),
  questions   jsonb       not null check (jsonb_typeof(questions) = 'array'),
  is_active   boolean     not null default false,
  created_at  timestamptz not null default now()
);

-- Chỉ một bộ đề được mở cho học sinh tại một thời điểm.
create unique index if not exists exam_sets_one_active on public.exam_sets ((true)) where is_active;

alter table public.exam_sets enable row level security;

-- Học sinh (khoá anon): chỉ đọc được bộ đề đang mở.
drop policy if exists "students can read active exam" on public.exam_sets;
create policy "students can read active exam" on public.exam_sets
  for select to anon using (is_active);

-- Giáo viên (đã đăng nhập): xem, thêm, đổi bộ đang mở, xóa.
drop policy if exists "teachers manage exams" on public.exam_sets;
create policy "teachers manage exams" on public.exam_sets
  for all to authenticated using (true) with check (true);

grant select on public.exam_sets to anon;
grant select, insert, update, delete on public.exam_sets to authenticated;

-- Mỗi bài nộp ghi bộ đề đã làm. Để trống = đề có sẵn trong mã nguồn.
-- restrict: không xóa được bộ đề đã có bài nộp (tránh chấm sai / mất bài).
alter table public.submissions
  add column if not exists exam_id uuid references public.exam_sets (id) on delete restrict;
