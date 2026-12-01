import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button, Card, Chip, Header, Screen, TextField } from '@/components/ui';
import type { ClaimCommand } from '@/features/claims/api/claims-api';
import { useClaim, useClaimCommand } from '@/features/claims/hooks/use-claims';
import { claimActions, claimStatusLabel } from '@/features/claims/utils/claim-actions';
import { ItemRow } from '@/features/items/components/item-row';
import { MiniMap } from '@/features/items/components/mini-map';
import type { Claim } from '@/types/api';

/** Hành động cần lý do: ô nhập hiện ngay trong màn (Alert.prompt chỉ có trên iOS). */
type ReasonKind = 'reject' | 'cancel' | 'dispute' | 'manualComplete';

const reasonForm: Record<ReasonKind, { title: string; button: string; min: number; hint: string }> =
  {
    reject: {
      title: 'Lý do từ chối',
      button: 'Từ chối yêu cầu',
      min: 5,
      hint: 'Người gửi sẽ thấy lý do này.',
    },
    cancel: {
      title: 'Lý do hủy',
      button: 'Hủy hẹn trả',
      min: 1,
      hint: 'Tin sẽ mở lại để người khác gửi yêu cầu.',
    },
    dispute: {
      title: 'Vì sao bạn nghĩ đây không phải chủ / không phải đồ của bạn?',
      button: 'Gửi cho quản trị viên',
      min: 1,
      hint: 'Quản trị viên sẽ xem xét; cuộc trò chuyện bị khóa.',
    },
    manualComplete: {
      title: 'Vì sao không quét được mã?',
      button: 'Xác nhận đã trả',
      min: 10,
      hint: 'Tự xác nhận không được cộng điểm uy tín.',
    },
  };

export default function ClaimScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const claim = useClaim(id);

  if (!claim.data) {
    return (
      <>
        <Header title="Yêu cầu nhận đồ" />
        <Screen
          edges={['bottom']}
          loading={claim.isPending}
          error={claim.error}
          onRetry={() => void claim.refetch()}
        />
      </>
    );
  }
  return <ClaimDetail claim={claim.data} />;
}

function ClaimDetail({ claim }: { claim: Claim }) {
  const command = useClaimCommand(claim.id);
  const [reasonFor, setReasonFor] = useState<ReasonKind | null>(null);
  const [reason, setReason] = useState('');
  const [report, setReport] = useState(false);
  const actions = claimActions(claim.role, claim.status);
  const finder = claim.role === 'finder';

  const run = (cmd: ClaimCommand) =>
    command.mutate(cmd, {
      onSuccess: () => {
        setReasonFor(null);
        setReason('');
      },
      onError: (e) => Alert.alert('Chưa thực hiện được', e.message),
    });

  const submitReason = () => {
    const text = reason.trim();
    if (!reasonFor) return;
    if (reasonFor === 'cancel') run({ kind: 'cancel', reason: text, reportViolation: report });
    else run({ kind: reasonFor, reason: text });
  };

  const confirm = (title: string, message: string, ok: string, cmd: ClaimCommand) =>
    Alert.alert(title, message, [
      { text: 'Thôi', style: 'cancel' },
      { text: ok, onPress: () => run(cmd) },
    ]);

  const openReason = (kind: ReasonKind) => {
    setReasonFor(kind);
    setReason('');
    setReport(false);
  };

  const form = reasonFor ? reasonForm[reasonFor] : null;

  return (
    <>
      <Header title="Yêu cầu nhận đồ" />
      <KeyboardAwareScrollView
        className="flex-1 bg-stone-50 dark:bg-stone-950"
        contentContainerStyle={{ gap: 16, padding: 16, paddingBottom: 40 }}
        bottomOffset={24}
      >
        <View className="gap-1">
          <Text className="text-title font-bold text-stone-900 dark:text-stone-50">
            {claimStatusLabel[claim.status]}
          </Text>
          <Text className="text-label text-stone-500 dark:text-stone-400">
            {finder ? 'Người gửi' : 'Người nhặt được'}: {claim.otherParty.displayName} · uy tín{' '}
            {claim.otherParty.reputation}
          </Text>
        </View>

        <ItemRow item={claim.item} />

        {claim.question ? (
          <Card>
            <Text className="text-label text-stone-500 dark:text-stone-400">Câu hỏi kín</Text>
            <Text className="pt-1 text-body text-stone-900 dark:text-stone-100">
              {claim.question}
            </Text>
            <Text className="pt-3 text-label text-stone-500 dark:text-stone-400">
              {finder ? 'Câu trả lời của người gửi' : 'Câu trả lời của bạn'}
            </Text>
            <Text className="pt-1 text-body font-semibold text-stone-900 dark:text-stone-100">
              {claim.answer}
            </Text>
          </Card>
        ) : null}

        {claim.rejectReason ? <Note label="Lý do từ chối" text={claim.rejectReason} /> : null}
        {claim.cancelReason ? <Note label="Lý do hủy" text={claim.cancelReason} /> : null}

        {claim.exactLocation ? (
          <View className="gap-2">
            <Text className="text-label text-stone-500 dark:text-stone-400">
              Vị trí chính xác nơi nhặt được
            </Text>
            <MiniMap point={claim.exactLocation} type="found" radiusM={null} />
          </View>
        ) : null}

        {form ? (
          <View className="gap-3">
            <TextField
              label={form.title}
              value={reason}
              onChangeText={setReason}
              maxLength={200}
              showCount
              multiline
              hint={form.hint}
            />
            {reasonFor === 'cancel' ? (
              <Chip
                role="checkbox"
                label="Báo người kia vi phạm"
                selected={report}
                onPress={() => setReport((r) => !r)}
              />
            ) : null}
            <Button
              title={form.button}
              variant={reasonFor === 'manualComplete' ? 'primary' : 'danger'}
              disabled={reason.trim().length < form.min}
              loading={command.isPending}
              onPress={submitReason}
            />
            <Button title="Thôi" variant="ghost" onPress={() => setReasonFor(null)} />
          </View>
        ) : (
          <View className="gap-3">
            {actions.includes('accept') ? (
              <Button
                title="Chấp nhận, đây là chủ"
                loading={command.isPending}
                onPress={() =>
                  confirm(
                    'Chấp nhận yêu cầu này?',
                    'Người gửi sẽ thấy vị trí chính xác và ảnh, hai bên nhắn tin hẹn trả. Các yêu cầu khác vẫn chờ.',
                    'Chấp nhận',
                    { kind: 'accept' },
                  )
                }
              />
            ) : null}
            {actions.includes('reject') ? (
              <Button
                title="Không đúng, từ chối"
                variant="secondary"
                onPress={() => openReason('reject')}
              />
            ) : null}
            {actions.includes('showCode') ? (
              <Button
                title="Hiện mã QR để trả đồ"
                onPress={() =>
                  router.push({ pathname: '/claims/[id]/handover', params: { id: claim.id } })
                }
              />
            ) : null}
            {actions.includes('scan') ? (
              <Button
                title="Quét mã QR nhận đồ"
                onPress={() =>
                  router.push({ pathname: '/claims/[id]/handover', params: { id: claim.id } })
                }
              />
            ) : null}
            {actions.includes('chat') ? (
              <Button
                title={claim.status === 'accepted' ? 'Nhắn tin hẹn gặp' : 'Xem lại tin nhắn'}
                variant="secondary"
                onPress={() =>
                  router.push({ pathname: '/claims/[id]/chat', params: { id: claim.id } })
                }
              />
            ) : null}
            {actions.includes('manualComplete') ? (
              <Button
                title="Đã trả nhưng không quét được mã"
                variant="ghost"
                onPress={() => openReason('manualComplete')}
              />
            ) : null}
            {actions.includes('withdraw') ? (
              <Button
                title="Rút yêu cầu"
                variant="ghost-danger"
                onPress={() =>
                  confirm('Rút yêu cầu?', 'Lần rút không bị tính là trả lời sai.', 'Rút', {
                    kind: 'withdraw',
                  })
                }
              />
            ) : null}
            {actions.includes('cancel') ? (
              <Button
                title="Hủy hẹn trả"
                variant="ghost-danger"
                onPress={() => openReason('cancel')}
              />
            ) : null}
            {actions.includes('dispute') ? (
              <Button
                title={finder ? 'Người này không phải chủ' : 'Đây không phải đồ của tôi'}
                variant="ghost-danger"
                onPress={() => openReason('dispute')}
              />
            ) : null}
          </View>
        )}
      </KeyboardAwareScrollView>
    </>
  );
}

function Note({ label, text }: { label: string; text: string }) {
  return (
    <Card>
      <Text className="text-label text-stone-500 dark:text-stone-400">{label}</Text>
      <Text className="pt-1 text-body text-stone-900 dark:text-stone-100">{text}</Text>
    </Card>
  );
}
