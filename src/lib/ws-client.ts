import { Client } from '@stomp/stompjs';
import { useEffect } from 'react';

import { queryClient } from './query-client';
import { keysFor, type LiveEvent, wsUrl } from './ws-events';

const invalidate = (keys: string[][]) =>
  keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));

/**
 * Giữ một kết nối STOMP khi đã đăng nhập (ADR-07). Mất kết nối (server Render ngủ, mạng yếu) thì tự nối lại sau 5 s
 * và tải lại hộp thư, claim, danh sách chat để bù sự kiện đã lỡ.
 */
export function useLiveEvents(token: string | null) {
  useEffect(() => {
    const base = process.env.EXPO_PUBLIC_API_URL;
    if (!token || !base) return;
    let connectedBefore = false;
    const client = new Client({
      brokerURL: wsUrl(base),
      connectHeaders: { Authorization: `Bearer ${token}` },
      heartbeatIncoming: 20_000,
      heartbeatOutgoing: 20_000,
      reconnectDelay: 5_000,
      // React Native: WebSocket không xử lý đúng frame chữ có NULL (tài liệu stompjs)
      forceBinaryWSFrames: true,
      appendMissingNULLonIncoming: true,
      onConnect: () => {
        if (connectedBefore) invalidate([['notifications'], ['claims'], ['chats']]);
        connectedBefore = true;
        client.subscribe('/user/queue/events', (frame) => {
          try {
            invalidate(keysFor(JSON.parse(frame.body) as LiveEvent));
          } catch {
            // frame hỏng: bỏ, lần tải sau vẫn đúng
          }
        });
      },
    });
    client.activate();
    return () => void client.deactivate();
  }, [token]);
}
