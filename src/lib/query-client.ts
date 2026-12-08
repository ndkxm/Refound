import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { onlineManager, type Query, QueryClient } from '@tanstack/react-query';

import { isRetryable, retryDelay } from './is-retryable';

/** Cache giữ trên máy tối đa 1 ngày (NFR-08). `gcTime` phải dài ít nhất bằng, không thì bị dọn trước khi lưu. */
export const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;

// Mất mạng thì query tạm dừng thay vì báo lỗi, có mạng lại thì tự tải lại (NFR-08).
// `isConnected` là null khi chưa đo xong: coi như có mạng để không chặn lần tải đầu.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: isRetryable, retryDelay, gcTime: CACHE_MAX_AGE },
    // Không tự gửi lại POST/PATCH (tránh tạo hai tin); màn hiện lỗi + nút "Thử lại" (07 §7.5).
    // `always`: mất mạng thì báo lỗi ngay, không treo chờ mạng (mutation treo sẽ bị lưu cache mà không chạy lại được).
    mutations: { retry: false, networkMode: 'always' },
  },
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'refound.query-cache',
});

/**
 * Chỉ lưu thứ cần xem lại khi mất mạng: danh sách, chi tiết, tin của tôi, danh mục. Không lưu câu hỏi kín và
 * đáp án (`secret`), tin theo khung bản đồ (nhiều; mất mạng thì bản đồ cũng không có nền), vị trí hiện tại.
 */
export function shouldPersist(query: Pick<Query, 'queryKey' | 'state'>) {
  if (query.state.status !== 'success') return false;
  const [root, kind] = query.queryKey;
  if (root === 'categories') return true;
  return root === 'items' && (kind === 'feed' || kind === 'detail' || kind === 'mine');
}
