-- Chat sau khi quét nhãn QR (P2-02): mỗi lượt quét là một cuộc trò chuyện ẩn danh giữa người quét và chủ nhãn.
-- Dùng chung bảng chat_messages với chat của claim; mỗi tin thuộc đúng một trong hai (claim hoặc lượt quét).
alter table refound.chat_messages
  alter column claim_id drop not null,
  add column scan_id bigint references refound.tag_scans(id) on delete cascade,
  add constraint chat_messages_thread_ck check (num_nonnulls(claim_id, scan_id) = 1);

create index chat_messages_scan_ix on refound.chat_messages (scan_id, id) where scan_id is not null;
