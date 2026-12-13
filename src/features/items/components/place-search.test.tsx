import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import { Location } from 'expo-location/next';
import { QueryClientProvider } from '@tanstack/react-query';

import { queryClient } from '@/lib/query-client';

import { PlaceSearch } from './place-search';

jest.mock('expo-location/next', () => ({ Location: { geocode: jest.fn() } }));

const mocked = jest.mocked(Location.geocode);
const place = {
  coordinates: { latitude: 10.7726, longitude: 106.6577 },
  name: 'QMF5+29C',
  formattedAddress: '268 Lý Thường Kiệt',
  city: null,
  country: null,
  isoCountryCode: null,
};
const onPick = jest.fn();

const search = async (text: string) => {
  await render(
    <QueryClientProvider client={queryClient}>
      <PlaceSearch center={() => ({ lat: 10.87, lng: 106.8 })} onPick={onPick} />
    </QueryClientProvider>,
  );
  const input = screen.getByLabelText('Tìm địa chỉ trên bản đồ');
  await fireEvent.changeText(input, text);
  await fireEvent(input, 'submitEditing');
};

beforeEach(() => {
  queryClient.clear();
  mocked.mockReset();
  onPick.mockClear();
});
afterEach(() => queryClient.clear());

it('chạm một địa chỉ thì trả tọa độ và đóng danh sách', async () => {
  mocked.mockResolvedValue([place]);
  await search('  Bách khoa ');

  const row = await screen.findByRole('button', {
    name: /^268 Lý Thường Kiệt\. Cách tâm bản đồ 19 km/,
  });
  expect(mocked).toHaveBeenCalledWith('Bách khoa', { locale: 'vi' });
  await userEvent.setup().press(row);

  expect(onPick).toHaveBeenCalledWith({ lat: 10.7726, lng: 106.6577 });
  expect(screen.queryByText('268 Lý Thường Kiệt')).toBeNull();
});

it('không thấy thì gợi ý cách gõ', async () => {
  mocked.mockResolvedValue([]);
  await search('cổng A');
  expect(await screen.findByText(/Không tìm thấy địa chỉ này/)).toBeTruthy();
});

it('gõ dưới 2 ký tự thì chưa tìm', async () => {
  await search(' a ');
  expect(mocked).not.toHaveBeenCalled();
});
