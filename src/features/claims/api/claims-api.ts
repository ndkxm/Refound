import { api } from '@/lib/api-client';
import type { ChatMessage, Claim } from '@/types/api';

export const getClaim = (id: string) => api<Claim>(`/claims/${id}`);

const PAGE = 100; // giới hạn của server

/** Mọi tin nhắn của claim, cũ trước; tải theo trang `after=<id>` tới khi hết. */
export async function listMessages(claimId: string) {
  const all: ChatMessage[] = [];
  let after = 0;
  for (;;) {
    const page = await api<ChatMessage[]>(
      `/claims/${claimId}/messages?after=${after}&limit=${PAGE}`,
    );
    all.push(...page);
    if (page.length < PAGE) return all;
    after = page[page.length - 1].id;
  }
}

export const sendMessage = (claimId: string, body: string) =>
  api<ChatMessage>(`/claims/${claimId}/messages`, { method: 'POST', body: { body } });
