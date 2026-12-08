import { act, renderHook } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';

import { useOnline } from './use-online';

afterEach(() => onlineManager.setOnline(true));

describe('useOnline', () => {
  it('đổi theo onlineManager: mất mạng rồi có lại', async () => {
    const { result } = await renderHook(() => useOnline());
    expect(result.current).toBe(true);

    await act(async () => onlineManager.setOnline(false));
    expect(result.current).toBe(false);

    await act(async () => onlineManager.setOnline(true));
    expect(result.current).toBe(true);
  });
});
