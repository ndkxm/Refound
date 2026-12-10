-- Mỗi lần người dùng gửi nhận diện kín (họ tên, 4 số cuối trên giấy tờ) khi tạo hoặc sửa tin (13.4, 13.5).
-- Giới hạn 10 lần / 24 giờ / người: không thì sửa tin mất liên tục rồi xem danh sách khớp ("Trùng 4 số cuối")
-- là dò ra được số trên giấy tờ người khác đã nhặt.
create table refound.identity_submissions (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references refound.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index identity_submissions_user_ix on refound.identity_submissions (user_id, created_at);
