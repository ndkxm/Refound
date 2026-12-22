import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';

import { useSlowRequest } from './use-slow-request';

const client = new QueryClient();
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const start = (queryKey: string[]) => {
  let finish = () => {};
  const queryFn = () => new Promise<null>((resolve) => (finish = () => resolve(null)));
  void client.fetchQuery({ queryKey, queryFn });
  return () => finish();
};
const wait = (ms: number) => act(async () => void (await jest.advanceTimersByTimeAsync(ms)));

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  client.clear();
  jest.useRealTimers();
});

describe('useSlowRequest', () => {
  it('chờ server quá 5 giây thì true, xong thì false', async () => {
    const { result } = await renderHook(() => useSlowRequest(), { wrapper });
    let finish = () => {};
    await act(async () => void (finish = start(['items', 'mine'])));

    await wait(4_900);
    expect(result.current).toBe(false);
    await wait(200);
    expect(result.current).toBe(true);

    finish();
    await wait(10);
    expect(result.current).toBe(false);
  });

  it('lấy vị trí GPS lâu thì không báo server chậm', async () => {
    const { result } = await renderHook(() => useSlowRequest(), { wrapper });
    let finish = () => {};
    await act(async () => void (finish = start(['current-location'])));
    await wait(6_000);
    expect(result.current).toBe(false);
    finish();
    await wait(10);
  });
});
