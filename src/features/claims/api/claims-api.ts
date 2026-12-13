import { api } from '@/lib/api-client';
import { jpegPart } from '@/features/items/api/items-api';
import type { ChatMessage, ChatSummary, Claim, ClaimSummary, GeoPoint, Page } from '@/types/api';

import type { ChatRef } from '../utils/chat-cache';

export const getClaim = (id: string) => api<Claim>(`/claims/${id}`);

/** `role`: claim mình gửi (`claimant`) hoặc claim trên tin mình nhặt (`finder`). */
export const listClaims = (role: 'claimant' | 'finder', cursor?: string | null) =>
  api<Page<ClaimSummary>>(
    `/claims?role=${role}&limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
  );

/** Câu hỏi kín của tin nhặt được (FR-CLAIM-01); đáp án không bao giờ gửi về app. */
export const getQuestion = (itemId: string) =>
  api<{ question: string }>(`/items/${itemId}/question`);

export const submitClaim = (itemId: string, answer: string, lostItemId?: string) =>
  api<Claim>(`/items/${itemId}/claims`, { method: 'POST', body: { answer, lostItemId } });

/** Hành động trên claim (05 §5.2); mọi hành động trả claim sau khi đổi. */
export type ClaimCommand =
  | { kind: 'accept' }
  | { kind: 'reject'; reason: string }
  | { kind: 'withdraw' }
  | { kind: 'cancel'; reason: string; reportViolation: boolean }
  | { kind: 'dispute'; reason: string }
  | { kind: 'manualComplete'; reason: string }
  | { kind: 'handover'; code: string };

const paths: Record<ClaimCommand['kind'], string> = {
  accept: 'accept',
  reject: 'reject',
  withdraw: 'withdraw',
  cancel: 'cancel',
  dispute: 'dispute',
  manualComplete: 'manual-complete',
  handover: 'handover',
};

export function runClaimCommand(id: string, { kind, ...body }: ClaimCommand) {
  return api<Claim>(`/claims/${id}/${paths[kind]}`, {
    method: 'POST',
    body: Object.keys(body).length ? body : undefined,
  });
}

/** C5b: mã mới thay mã cũ, hết hạn sau 10 phút. */
export const createHandoverCode = (id: string) =>
  api<{ code: string; expiresAt: string }>(`/claims/${id}/handover-code`, { method: 'POST' });

/** Mọi cuộc chat của mình (nhận đồ và nhãn QR), mới nhất trước. */
export const listChats = () => api<ChatSummary[]>('/chats');

/** Đã mở cuộc chat: thông báo chat của cuộc đó thành đã đọc, tin sau mới có thông báo mới. */
export const markChatRead = ({ kind, id }: ChatRef) =>
  api<void>(`/chats/${kind}/${id}/read`, { method: 'POST' });

const PAGE = 100; // giới hạn của server

/** Mọi tin nhắn của cuộc chat ở `path`, cũ trước; tải theo trang `after=<id>` tới khi hết. */
export async function listMessages(path: string) {
  const all: ChatMessage[] = [];
  let after = 0;
  for (;;) {
    const page = await api<ChatMessage[]>(`${path}?after=${after}&limit=${PAGE}`);
    all.push(...page);
    if (page.length < PAGE) return all;
    after = page[page.length - 1].id;
  }
}

/** Tin chữ `{body}` hoặc tin vị trí `{location}`. */
export const sendMessage = (path: string, content: { body: string } | { location: GeoPoint }) =>
  api<ChatMessage>(path, { method: 'POST', body: content });

/** Tin ảnh: multipart phần `image`, JPEG ≤ 1 MB. */
export function sendImage(path: string, jpeg: Uint8Array) {
  const form = new FormData();
  form.append('image', jpegPart(jpeg, 'chat.jpg'));
  return api<ChatMessage>(`${path}/image`, { method: 'POST', body: form, timeoutMs: 60_000 });
}
