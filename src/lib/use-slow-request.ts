import { type Query, useIsFetching, useIsMutating } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

const SLOW_AFTER_MS = 5_000;

/** Query chạy trên máy, chậm không phải do mạng hay server. */
const LOCAL_QUERIES: unknown[] = ['current-location', 'known-location', 'place-search'];
const callsServer = (query: Pick<Query, 'queryKey'>) => !LOCAL_QUERIES.includes(query.queryKey[0]);

/** `true` khi app chờ server liên tục quá 5 giây (kể cả lúc nghỉ giữa các lần thử lại), tắt khi mọi yêu cầu xong. */
export function useSlowRequest() {
  const fetching = useIsFetching({ predicate: callsServer });
  const mutating = useIsMutating();
  const busy = fetching + mutating > 0;
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [busy]);

  return slow;
}
