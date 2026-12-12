import { useLocalSearchParams } from 'expo-router';

import { Header } from '@/components/ui';
import { ChatThread } from '@/features/claims/components/chat-thread';
import { t } from '@/i18n';

/** Chat ẩn danh giữa người quét nhãn QR và chủ món đồ (P2-02); tin đầu là lời nhắn lúc quét. */
export default function TagChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Header title={t('Trò chuyện về nhãn QR')} />
      <ChatThread thread={{ kind: 'scan', id }} canWrite />
    </>
  );
}
