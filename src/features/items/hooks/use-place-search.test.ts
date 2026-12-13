import { Location } from 'expo-location/next';

import { findPlaces } from './use-place-search';

jest.mock('expo-location/next', () => ({ Location: { geocode: jest.fn() } }));

const mocked = jest.mocked(Location.geocode);
const found = (formattedAddress: string) => ({
  coordinates: { latitude: 10.77, longitude: 106.65 },
  name: null,
  formattedAddress,
  city: null,
  country: null,
  isoCountryCode: null,
});

beforeEach(() => mocked.mockReset());

describe('findPlaces', () => {
  it('tìm nguyên văn và thêm "TP.HCM", gộp cả hai', async () => {
    mocked.mockImplementation((q) => Promise.resolve([found(q)]));
    const places = await findPlaces('Bách khoa');
    expect(mocked).toHaveBeenCalledWith('Bách khoa', { locale: 'vi' });
    expect(places.map((p) => p.formattedAddress)).toEqual(['Bách khoa', 'Bách khoa, TP.HCM']);
  });

  it('một câu lỗi thì vẫn dùng câu kia', async () => {
    mocked.mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce([found('B')]);
    expect(await findPlaces('x y')).toHaveLength(1);
  });

  it('không có gì để hiện mà có câu lỗi thì báo lỗi, không nói là không tìm thấy', async () => {
    mocked.mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce([]);
    await expect(findPlaces('x y')).rejects.toThrow('timeout');
    mocked.mockResolvedValue([]);
    await expect(findPlaces('x y')).resolves.toEqual([]);
  });
});
