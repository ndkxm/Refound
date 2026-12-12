import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Header, Screen } from '@/components/ui';
import { parseTagQr } from '@/features/tags/utils/tag-qr';
import { t } from '@/i18n';

/** Máy quét nhãn QR dán trên đồ nhặt được (FR-TAG-01); quét đúng nhãn thì mở màn nhắn chủ đồ. */
export default function TagScanScreen() {
  const [permission, request] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  // Camera đọc cùng mã nhiều lần mỗi giây: chỉ điều hướng một lần.
  const done = useRef(false);

  const open = (data: string) => {
    if (done.current) return true;
    const code = parseTagQr(data);
    if (!code) return false;
    done.current = true;
    router.replace(`/tag/${code}`);
    return true;
  };

  // Người nhặt chụp nhãn lại trước rồi mới mở app, hoặc không cho quyền camera: đọc mã từ ảnh.
  const fromImage = async () => {
    setError(null);
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (res.canceled) return;
    setReading(true);
    try {
      const found = await scanFromURLAsync(res.assets[0].uri, ['qr']);
      if (found.length === 0) setError(t('Không tìm thấy mã QR trong ảnh.'));
      else if (!found.some((r) => open(r.data))) setError(t('Đây không phải nhãn Refound.'));
    } catch {
      setError(t('Không đọc được ảnh này, thử ảnh khác.'));
    } finally {
      setReading(false);
    }
  };

  const pickButton = (
    <Button
      title={t('Chọn ảnh có mã QR')}
      variant="secondary"
      loading={reading}
      onPress={() => void fromImage()}
    />
  );

  if (!permission) return <Screen loading />;
  if (!permission.granted) {
    return (
      <>
        <Header title={t('Quét nhãn QR')} />
        <Screen
          edges={['bottom']}
          empty
          emptyIcon="camera"
          emptyTitle={t('Cần quyền dùng camera')}
          emptyHint={
            error ??
            t(
              'Refound chỉ dùng camera để quét nhãn QR dán trên đồ. Bạn cũng có thể chọn ảnh đã chụp nhãn.',
            )
          }
          emptyAction={
            <View className="gap-2">
              <Button title={t('Cho phép camera')} onPress={() => void request()} />
              {pickButton}
            </View>
          }
        />
      </>
    );
  }

  const onScan = ({ data }: { data: string }) => {
    if (!open(data)) setError(t('Đây không phải nhãn Refound.'));
  };

  return (
    <>
      <Header title={t('Quét nhãn QR')} />
      <View className="flex-1 bg-black">
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={onScan}
        />
        <View className="gap-3 bg-stone-950 p-4 pb-8">
          <Text className="text-center text-body text-white">
            {t('Hướng camera vào nhãn QR Refound dán trên món đồ.')}
          </Text>
          {error ? <Text className="text-center text-label text-danger-300">{error}</Text> : null}
          {pickButton}
        </View>
      </View>
    </>
  );
}
