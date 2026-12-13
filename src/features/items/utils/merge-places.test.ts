import { mergePlaces } from './merge-places';

const at = (latitude: number, longitude: number, formattedAddress: string | null) => ({
  coordinates: { latitude, longitude },
  formattedAddress,
});
const center = { lat: 10.87, lng: 106.8 };

describe('mergePlaces', () => {
  it('xếp gần trước: thêm "TP.HCM" thì Bách khoa ở TP.HCM đứng trên Hà Nội', () => {
    const places = mergePlaces(
      [
        at(21.00618, 105.84313, '1 Đ. Đại Cồ Việt, Hà Nội'),
        at(10.7726, 106.6577, '268 Lý Thường Kiệt'),
      ],
      center,
    );
    expect(places.map((p) => p.address)).toEqual([
      '268 Lý Thường Kiệt',
      '1 Đ. Đại Cồ Việt, Hà Nội',
    ]);
    expect(places[0]).toMatchObject({ lat: 10.7726, lng: 106.6577 });
    // Δlat 0,0974° ≈ 10,83 km; Δlng 0,1423° × cos 10,82° ≈ 15,54 km → ≈ 18,94 km
    expect(places[0].distance / 1000).toBeCloseTo(18.94, 1);
  });

  it('hai câu tìm ra cùng một chỗ (dưới 50 m) thì giữ một dòng', () => {
    // 0,0002° vĩ độ ≈ 22 m; 0,001° ≈ 111 m
    const places = mergePlaces(
      [at(10.871, 106.8, 'A'), at(10.8712, 106.8, 'A trùng'), at(10.872, 106.8, 'B')],
      center,
    );
    expect(places.map((p) => p.address)).toEqual(['A', 'B']);
  });

  it('bỏ kết quả không có chữ địa chỉ', () => {
    expect(mergePlaces([at(10.87, 106.8, null)], center)).toEqual([]);
  });
});
