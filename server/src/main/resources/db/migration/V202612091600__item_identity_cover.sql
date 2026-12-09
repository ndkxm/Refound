-- G01 (D15): tin giấy tờ hiện bản ảnh đã vẽ che, gợi ý che bớt, nhận diện kín. Thiết kế: docs/kien-truc/13-giay-to.md.

-- Người nhặt chọn hiện bản che (13.2); chỉ tin nhặt được. id_hint là chữ cái đầu họ tên đã che (13.3), công khai.
alter table refound.items
  add column public_images boolean not null default false,
  add column id_hint text check (char_length(id_hint) <= 200),
  add constraint items_public_images_found_ck check (not public_images or type = 'found');

-- Bản đã vẽ che của từng ảnh (13.2): có thì có đủ bản lớn và bản nhỏ. Ảnh gốc vẫn ở full_path, thumb_path.
alter table refound.item_images
  add column cover_full_path text,
  add column cover_thumb_path text,
  add constraint item_images_cover_pair_ck check ((cover_full_path is null) = (cover_thumb_path is null));

-- Họ tên và 4 ký tự cuối trên thẻ, chỉ lưu HMAC (13.4, BR-16). Bảng riêng như verification_secrets để không bao
-- giờ bị kéo theo khi đọc items.
create table refound.item_identifiers (
  item_id     uuid primary key references refound.items(id) on delete cascade,
  name_hmac   bytea check (octet_length(name_hmac) = 32),
  suffix_hmac bytea check (octet_length(suffix_hmac) = 32),
  check (name_hmac is not null or suffix_hmac is not null)
);
create index item_identifiers_suffix_ix on refound.item_identifiers (suffix_hmac);

-- Ứng viên do trùng nhận diện kín (13.4, G02).
alter table refound.match_candidates drop constraint match_candidates_source_check;
alter table refound.match_candidates
  add constraint match_candidates_source_check check (source in ('auto','finder_report','identity'));
