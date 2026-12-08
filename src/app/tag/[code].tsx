import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button, Chip, Header, Icon, Screen, TextField, useThemeColors } from '@/components/ui';
import { useCurrentLocation } from '@/features/items/hooks/use-location';
import { useScanTag } from '@/features/tags/hooks/use-tags';
import { isTagCode } from '@/features/tags/utils/tag-qr';

const MAX_MESSAGE = 500;

/**
 * Nhắn chủ món đồ có dán nhãn QR (FR-TAG-01). Mở từ máy quét trong app hoặc từ link `refound://tag/<code>` khi quét
 * bằng camera điện thoại. Người quét không thấy tên nhãn hay chủ; chủ không thấy ai quét.
 */
export default function TagMessageScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();

  if (!isTagCode(code)) {
    return (
      <>
        <Header title="Nhãn QR" />
        <Screen
          edges={['bottom']}
          empty
          emptyIcon="alert"
          emptyTitle="Mã QR không hợp lệ"
          emptyHint="Mã này không phải nhãn Refound hoặc bị hỏng. Thử quét lại."
          emptyAction={<Button title="Quét lại" onPress={() => router.replace('/tags/scan')} />}
        />
      </>
    );
  }
  return <MessageForm code={code} />;
}

function MessageForm({ code }: { code: string }) {
  const theme = useThemeColors();
  const scan = useScanTag();
  const { locate } = useCurrentLocation();
  const [message, setMessage] = useState('');
  const [withLocation, setWithLocation] = useState(true);
  const [locating, setLocating] = useState(false);
  const trimmed = message.trim();

  const send = async () => {
    setLocating(withLocation);
    // Không lấy được vị trí (từ chối quyền, tắt GPS) thì vẫn gửi lời nhắn.
    const location = withLocation ? await locate() : null;
    setLocating(false);
    scan.mutate(
      { code, message: trimmed, location },
      {
        onSuccess: () => {
          // Rung chỉ là phụ: bản build thiếu module rung thì bỏ qua, không làm hỏng luồng.
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          Alert.alert(
            'Đã báo cho chủ món đồ',
            'Cảm ơn bạn! Nếu muốn, bạn có thể đăng tin nhặt được để chủ gửi yêu cầu nhận lại.',
            [
              {
                text: 'Đăng tin nhặt được',
                onPress: () =>
                  router.replace({ pathname: '/items/new', params: { type: 'found' } }),
              },
              { text: 'Xong', onPress: () => router.replace('/') },
            ],
          );
        },
      },
    );
  };

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header title="Báo cho chủ món đồ" back="close" />
      <KeyboardAwareScrollView
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View className="gap-5 p-5">
          <View className="items-center gap-3 pt-2">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-lost-50 dark:bg-lost-950">
              <Icon name="qr-code" size={30} color={theme.lost} />
            </View>
            <Text className="text-center text-title font-semibold text-stone-900 dark:text-stone-100">
              Bạn vừa quét nhãn của một món đồ
            </Text>
            <Text className="text-center text-body text-stone-600 dark:text-stone-400">
              Chủ món đồ sẽ nhận được lời nhắn của bạn. Hai bên không thấy tên hay thông tin liên
              lạc của nhau.
            </Text>
          </View>

          <TextField
            testID="tag-message"
            label="Lời nhắn"
            hint="Nói chủ đồ biết bạn để đồ ở đâu, hoặc hẹn trả thế nào."
            placeholder="Ví dụ: Mình nhặt ở thư viện, đã gửi phòng bảo vệ khu A"
            value={message}
            onChangeText={setMessage}
            maxLength={MAX_MESSAGE}
            showCount
            multiline
          />

          <View className="flex-row">
            <Chip
              role="checkbox"
              icon="locate"
              label="Gửi kèm vị trí hiện tại"
              selected={withLocation}
              onPress={() => setWithLocation(!withLocation)}
            />
          </View>

          {scan.error ? (
            <Text
              accessibilityRole="alert"
              className="text-center text-label text-danger-700 dark:text-danger-300"
            >
              {scan.error.message}
            </Text>
          ) : null}

          <Button
            title={locating ? 'Đang lấy vị trí…' : 'Gửi cho chủ món đồ'}
            size="lg"
            icon={<Icon name="send" size={20} color={theme.onSolid} />}
            loading={locating || scan.isPending}
            disabled={trimmed.length === 0}
            onPress={() => void send()}
          />
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}
