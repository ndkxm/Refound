import { api } from './api-client';

const respond = (status: number, body: string) =>
  jest.spyOn(global, 'fetch').mockResolvedValue(new Response(body || null, { status }));

afterEach(() => jest.restoreAllMocks());

describe('api: phản hồi thành công', () => {
  it('201 không có body (POST /items/{id}/reports) trả undefined, không ném lỗi parse JSON', async () => {
    respond(201, '');
    await expect(
      api<void>('/items/a1/reports', { method: 'POST', body: { reason: 'Khác' } }),
    ).resolves.toBeUndefined();
  });

  it('204 trả undefined', async () => {
    respond(204, '');
    await expect(api<void>('/x', { method: 'POST' })).resolves.toBeUndefined();
  });

  it('có body thì trả JSON đã parse', async () => {
    respond(201, '{"matchId":"m1"}');
    await expect(api<{ matchId: string }>('/x', { method: 'POST' })).resolves.toEqual({
      matchId: 'm1',
    });
  });
});
