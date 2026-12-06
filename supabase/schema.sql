-- Chạy file này trong Supabase → SQL Editor (một lần).
create table if not exists public.submissions (
  id            uuid primary key,
  student_name  text        not null check (char_length(student_name) between 3 and 80),
  class_name    text        not null check (char_length(class_name) between 2 and 20),
  kind          text        not null check (kind in ('all', 'custom')),
  question_ids  text[]      not null,
  answers       jsonb       not null,
  submitted_at  timestamptz not null default now(),
  essay_scores  jsonb,
  essay_total   numeric,
  graded_at     timestamptz
);

alter table public.submissions enable row level security;

-- Học sinh (khoá anon): CHỈ được gửi bài mới, không đọc, không sửa, không tự đặt điểm tự luận.
drop policy if exists "students can submit" on public.submissions;
create policy "students can submit" on public.submissions
  for insert to anon
  with check (essay_scores is null and essay_total is null and graded_at is null);

-- Giáo viên (đã đăng nhập): đọc và nhập điểm.
drop policy if exists "teachers can read" on public.submissions;
create policy "teachers can read" on public.submissions
  for select to authenticated using (true);

drop policy if exists "teachers can grade" on public.submissions;
create policy "teachers can grade" on public.submissions
  for update to authenticated using (true) with check (true);

-- Quyền ở mức bảng (RLS vẫn áp dụng bên trên).
grant insert on public.submissions to anon;
grant select, update on public.submissions to authenticated;
