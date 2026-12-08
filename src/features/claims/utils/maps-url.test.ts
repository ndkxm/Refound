import { mapsUrl } from './maps-url';

describe('mapsUrl', () => {
  it('ghim đúng vĩ độ trước, kinh độ sau', () => {
    expect(mapsUrl({ lat: 10.87, lng: 106.8 })).toBe(
      'https://www.google.com/maps/search/?api=1&query=10.87,106.8',
    );
  });
});
