-- P1-13: dHash 64 bit của ảnh để nghi trùng theo ảnh (04 §4.5). Null khi ảnh không giải mã được hoặc ảnh có từ trước.
alter table refound.item_images add column dhash bigint;
