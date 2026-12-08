import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const isOnline = () => onlineManager.isOnline();

/** Có mạng hay không, theo `onlineManager` (nối với NetInfo trong `query-client.ts`). */
export function useOnline() {
  return useSyncExternalStore(onlineManager.subscribe.bind(onlineManager), isOnline);
}
