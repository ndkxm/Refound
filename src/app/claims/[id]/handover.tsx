import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Button, Header, Screen } from '@/components/ui';
import { useClaim, useClaimCommand, useHandoverCode } from '@/features/claims/hooks/use-claims';
import { handoverQr, parseHandoverQr } from '@/features/claims/utils/parse-handover-qr';
import { t } from '@/i18n';
import { formatDateTime } from '@/lib/format-time';
import type { Claim } from '@/types/api';

/** Bàn giao (FR-CLAIM-04, 05 C5b–C6): người nhặt hiện QR, chủ quét. Mã dùng một lần, hết hạn sau 10 phút. */
export default function HandoverScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const claim = useClaim(id);

  return (
    <>
      <Header title={t('Trả đồ bằng mã QR')} />
      {claim.data ? (
        claim.data.status === 'completed' ? (
          <Done />
        ) : claim.data.status !== 'accepted' ? (
          <Closed />
        ) : claim.data.role === 'finder' ? (
          <ShowCode claim={claim.data} onRefresh={() => void claim.refetch()} />
        ) : (
          <Scan claim={claim.data} />
        )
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

function ShowCode({ claim, onRefresh }: { claim: Claim; onRefresh: () => void }) {
  const code = useHandoverCode(claim.id);
  const { mutate } = code;

  useEffect(() => mutate(), [mutate]);
  // Chủ quét xong thì server gửi claim.updated qua WebSocket; tải lại thêm mỗi 3 giây phòng khi mất kết nối.
  useEffect(() => {
    const timer = setInterval(onRefresh, 3_000);
    return () => clearInterval(timer);
  }, [onRefresh]);

  return (
    <Screen edges={['bottom']} loading={code.isPending} error={code.error} onRetry={() => mutate()}>
      {code.data ? (
        <View className="flex-1 items-center justify-center gap-6 p-6">
          <View className="rounded-3xl bg-white p-5">
            <QRCode value={handoverQr(claim.id, code.data.code)} size={240} />
          </View>
          <Text className="text-center text-body text-stone-700 dark:text-stone-300">
            {t(
              'Đưa mã này cho chủ đồ quét khi gặp. Mã hết hạn lúc {0}.',
              formatDateTime(code.data.expiresAt),
            )}
          </Text>
          <Button title={t('Tạo mã mới')} variant="secondary" onPress={() => mutate()} />
        </View>
      ) : null}
    </Screen>
  );
}

function Scan({ claim }: { claim: Claim }) {
  const [permission, request] = useCameraPermissions();
  const command = useClaimCommand(claim.id);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  // Camera đọc lại cùng mã liên tục: mã vừa bị server từ chối thì bỏ qua, chỉ gọi lại khi quét mã khác.
  const rejected = useRef<string | null>(null);

  if (!permission) return <Screen edges={['bottom']} loading />;
  if (!permission.granted) {
    return (
      <Screen
        edges={['bottom']}
        empty
        emptyIcon="camera"
        emptyTitle={t('Cần quyền dùng camera')}
        emptyHint={t('Refound chỉ dùng camera để quét mã QR của người nhặt được.')}
        emptyAction={<Button title={t('Cho phép camera')} onPress={() => void request()} />}
      />
    );
  }

  const onScan = ({ data }: { data: string }) => {
    if (busy.current || data === rejected.current) return;
    const parsed = parseHandoverQr(data);
    if (!parsed || parsed.claimId !== claim.id) {
      setError(t('Đây không phải mã trả đồ của yêu cầu này.'));
      return;
    }
    busy.current = true;
    command.mutate(
      { kind: 'handover', code: parsed.code },
      {
        onSuccess: () => {
          // Rung chỉ là phụ: bản build thiếu module rung thì bỏ qua, không làm hỏng luồng.
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          Alert.alert(t('Đã nhận lại đồ'), t('Cảm ơn bạn đã dùng Refound.'));
          router.back();
        },
        onError: (e) => {
          setError(e.message);
          rejected.current = data;
          busy.current = false;
        },
      },
    );
  };

  return (
    <View className="flex-1 bg-black">
      <CameraView
        style={{ flex: 1 }}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={command.isPending ? undefined : onScan}
      />
      <View className="gap-2 bg-stone-950 p-4 pb-8">
        <Text className="text-center text-body text-white">
          {command.isPending
            ? t('Đang xác nhận…')
            : t('Hướng camera vào mã QR trên máy người nhặt được.')}
        </Text>
        {error ? <Text className="text-center text-label text-danger-300">{error}</Text> : null}
      </View>
    </View>
  );
}

/** Claim bị hủy, tranh chấp hoặc chưa được chấp nhận: mã QR không còn dùng được. */
function Closed() {
  return (
    <Screen
      edges={['bottom']}
      empty
      emptyIcon="inbox"
      emptyTitle={t('Không thể bàn giao')}
      emptyHint={t('Yêu cầu này không còn ở bước hẹn trả, mã QR không dùng được nữa.')}
      emptyAction={<Button title={t('Quay lại')} onPress={() => router.back()} />}
    />
  );
}

function Done() {
  return (
    <Screen
      edges={['bottom']}
      empty
      emptyIcon="check"
      emptyTitle={t('Đã trả đồ xong')}
      emptyHint={t('Yêu cầu đã hoàn tất. Cảm ơn bạn!')}
      emptyAction={<Button title={t('Quay lại')} onPress={() => router.back()} />}
    />
  );
}
