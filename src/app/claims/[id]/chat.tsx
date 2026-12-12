import { useLocalSearchParams } from 'expo-router';

import { Header, Screen } from '@/components/ui';
import { ChatThread } from '@/features/claims/components/chat-thread';
import { useClaim } from '@/features/claims/hooks/use-claims';
import { t, trUserText } from '@/i18n';

/** Chat ẩn danh với bên kia của yêu cầu nhận đồ (FR-CLAIM-03). */
export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const claim = useClaim(id);

  return (
    <>
      <Header
        title={claim.data ? trUserText(claim.data.otherParty.displayName) : t('Trò chuyện')}
      />
      {claim.data ? (
        <ChatThread thread={{ kind: 'claim', id }} canWrite={claim.data.status === 'accepted'} />
      ) : (
        <Screen
          edges={['bottom']}
          loading={claim.isPending}
          error={claim.error}
          onRetry={() => void claim.refetch()}
        />
      )}
    </>
  );
}
