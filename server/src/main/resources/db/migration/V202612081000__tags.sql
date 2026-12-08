-- P2-02: nhãn QR dán lên đồ (FR-TAG-01, 02 §2.2 bảng tags). Người nhặt quét nhãn → nhắn tới chủ, không ai thấy
-- danh tính của nhau.
set search_path = refound, extensions;

-- code in vào QR (refound://tag/<code>), ngẫu nhiên 96 bit. Giữ nguyên văn (không băm) vì chủ cần in lại nhãn.
create table refound.tags (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references refound.users(id) on delete cascade,
  label      text not null check (char_length(label) between 2 and 40),
  code       text not null unique check (code ~ '^[A-Za-z0-9_-]{16}$'),
  created_at timestamptz not null default now()
);
create index tags_owner_ix on refound.tags (owner_id, created_at desc);

-- Mỗi lần quét kèm lời nhắn; vị trí chỉ có khi người quét đồng ý gửi. scanner_id không bao giờ trả về cho chủ.
create table refound.tag_scans (
  id         bigint generated always as identity primary key,
  tag_id     uuid not null references refound.tags(id) on delete cascade,
  scanner_id uuid not null references refound.users(id) on delete cascade,
  message    text not null check (char_length(message) between 1 and 500),
  location   geography(Point, 4326),
  created_at timestamptz not null default now()
);
create index tag_scans_tag_ix     on refound.tag_scans (tag_id, created_at desc);
create index tag_scans_scanner_ix on refound.tag_scans (scanner_id, tag_id, created_at desc);  -- giới hạn quét lại
