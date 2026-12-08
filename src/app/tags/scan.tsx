import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button, Header, Screen } from '@/components/ui';
import { parseTagQr } from '@/features/tags/utils/tag-qr';

/** Máy quét nhãn QR dán trên đồ nhặt được (FR-TAG-01); quét đúng nhãn thì mở màn nhắn chủ đồ. */
export default function TagScanScreen() {
  const [permission, request] = useCameraPermissions();
  const [error, setError] = useState<string | null>(null);
  // Camera đọc cùng mã nhiều lần mỗi giây: chỉ điều hướng một lần.
  const done = useRef(false);

  if (!permission) return <Screen loading />;
  if (!permission.granted) {
    return (
      <>
        <Header title="Quét nhãn QR" />
        <Screen
          edges={['bottom']}
          empty
          emptyIcon="camera"
          emptyTitle="Cần quyền dùng camera"
          emptyHint="Refound chỉ dùng camera để quét nhãn QR dán trên đồ."
          emptyAction={<Button title="Cho phép camera" onPress={() => void request()} />}
        />
      </>
    );
  }

  const onScan = ({ data }: { data: string }) => {
    if (done.current) return;
    const code = parseTagQr(data);
    if (!code) {
      setError('Đây không phải nhãn Refound.');
      return;
    }
    done.current = true;
    router.replace(`/tag/${code}`);
  };

  return (
    <>
      <Header title="Quét nhãn QR" />
      <View className="flex-1 bg-black">
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={onScan}
        />
        <View className="gap-2 bg-stone-950 p-4 pb-8">
          <Text className="text-center text-body text-white">
            Hướng camera vào nhãn QR Refound dán trên món đồ.
          </Text>
          {error ? <Text className="text-center text-label text-danger-300">{error}</Text> : null}
        </View>
      </View>
    </>
  );
}
