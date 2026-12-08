-- Tin nhắn ảnh và vị trí trong chat (claim và nhãn QR): mỗi tin có đúng một trong chữ, ảnh, vị trí.
-- Ảnh nằm trong bucket private như ảnh tin (ADR-06), đọc bằng signed URL; vị trí là điểm hẹn gặp, lưu chính xác
-- vì chỉ hai bên của cuộc chat thấy.
alter table refound.chat_messages
  alter column body drop not null,
  add column image_path text,
  add column location geography(Point, 4326),
  add constraint chat_messages_content_ck check (num_nonnulls(body, image_path, location) = 1);
