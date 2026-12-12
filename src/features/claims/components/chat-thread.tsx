import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, FlatList, Linking, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, IconButton, Screen, useThemeColors } from '@/components/ui';
import { currentPosition } from '@/features/items/hooks/use-location';
import { distanceMeters, formatDistance } from '@/features/items/utils/format-distance';
import { formatRelative } from '@/lib/format-time';
import { queryClient } from '@/lib/query-client';
import type { ChatMessage, GeoPoint } from '@/types/api';
import { cn } from '@/utils/cn';

import { type Outgoing, useMessages, useSendMessage } from '../hooks/use-chat';
import { useKnownLocation } from '../hooks/use-known-location';
import { type ChatRef, isPending } from '../utils/chat-cache';
import { mapsUrl } from '../utils/maps-url';
import { ZoomableImage } from './zoomable-image';

const MAX_BODY = 1000;

/**
 * Chat ẩn danh: của claim (FR-CLAIM-03, chỉ gửi được khi claim `accepted`, đọc lại được sau đó) hoặc của lượt quét
 * nhãn QR (P2-02). Tin đến qua sự kiện WebSocket (tải lại danh sách), không gửi qua WebSocket. Gửi được chữ (emoji
 * gõ từ bàn phím), một ảnh (chụp hoặc chọn từ thư viện, chạm để xem toàn màn hình và phóng to), hoặc vị trí hiện tại.
 */
export function ChatThread({ thread, canWrite }: { thread: ChatRef; canWrite: boolean }) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  const messages = useMessages(thread);
  const send = useSendMessage(thread);
  const here = useKnownLocation(!!messages.data?.some((m) => m.location));
  const [draft, setDraft] = useState('');
  const [viewing, setViewing] = useState<string | null>(null);
  const body = draft.trim();

  const post = (m: Outgoing, onError?: () => void) =>
    send.mutate(m, {
      onError: (e) => {
        onError?.();
        Alert.alert('Chưa gửi được', e.message);
      },
    });

  const submit = () => {
    if (!body) return;
    setDraft(''); // ô trống ngay nên chạm hai lần không gửi trùng
    post({ body }, () => setDraft((d) => d || body)); // trả lại nội dung để gửi lại, trừ khi đã gõ tin mới
  };

  const sendPicked = (res: ImagePicker.ImagePickerResult) => {
    const a = res.canceled ? null : res.assets[0];
    if (a) post({ photo: { uri: a.uri, width: a.width, height: a.height } });
  };

  const fromCamera = async () => {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      Alert.alert(
        'Chưa có quyền dùng camera',
        'Bật quyền camera cho Refound trong Cài đặt để chụp ảnh.',
      );
      return;
    }
    sendPicked(await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 }));
  };

  const pickImage = () =>
    Alert.alert('Gửi ảnh', undefined, [
      { text: 'Chụp ảnh', onPress: () => void fromCamera() },
      {
        text: 'Chọn từ thư viện',
        onPress: async () =>
          sendPicked(
            await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 }),
          ),
      },
      { text: 'Hủy', style: 'cancel' },
    ]);

  const shareLocation = () =>
    Alert.alert('Gửi vị trí hiện tại?', 'Người kia sẽ thấy chính xác chỗ bạn đang đứng.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Gửi',
        onPress: async () => {
          const point = await currentPosition();
          if (point) {
            queryClient.setQueryData(['known-location'], point); // vừa có quyền: ghi khoảng cách ngay
            post({ location: point });
          } else
            Alert.alert(
              'Chưa lấy được vị trí',
              'Bật định vị và cho Refound quyền truy cập vị trí trong Cài đặt.',
            );
        },
      },
    ]);

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1">
      <Screen
        edges={[]}
        loading={messages.isPending}
        error={messages.error}
        onRetry={() => void messages.refetch()}
        empty={messages.data?.length === 0}
        emptyIcon="inbox"
        emptyTitle="Chưa có tin nhắn"
        emptyHint={
          canWrite
            ? 'Hẹn giờ và chỗ gặp để trả đồ. Đừng gửi số điện thoại hay mật khẩu.'
            : 'Chỉ nhắn tin được khi yêu cầu đang được chấp nhận.'
        }
      >
        <FlatList
          inverted
          data={[...(messages.data ?? [])].reverse()}
          keyExtractor={(m) => String(m.id)}
          contentContainerClassName="gap-2 px-4 py-3"
          renderItem={({ item }) => <Bubble message={item} here={here} onOpenImage={setViewing} />}
        />
      </Screen>

      {canWrite ? (
        <View
          className="flex-row items-end gap-2 border-t border-stone-200 bg-white px-3 pt-2 dark:border-stone-800 dark:bg-stone-900"
          style={{ paddingBottom: insets.bottom + 8 }}
        >
          <IconButton icon="image" label="Gửi ảnh" onPress={pickImage} />
          <IconButton icon="map-pin" label="Gửi vị trí hiện tại" onPress={shareLocation} />
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Nhắn tin…"
            placeholderTextColor={theme.muted}
            accessibilityLabel="Nội dung tin nhắn"
            multiline
            maxLength={MAX_BODY}
            className="max-h-32 min-h-11 flex-1 rounded-2xl bg-stone-100 px-4 py-2.5 text-body text-stone-900 dark:bg-stone-800 dark:text-stone-100"
          />
          <IconButton
            icon="send"
            label="Gửi tin nhắn"
            color={body ? theme.found : theme.muted}
            onPress={submit}
          />
        </View>
      ) : (
        <Text
          className="border-t border-stone-200 px-4 pt-3 text-center text-label text-stone-500 dark:border-stone-800 dark:text-stone-400"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          Cuộc trò chuyện đã đóng. Bạn vẫn xem lại được tin nhắn cũ.
        </Text>
      )}

      <ImageViewer url={viewing} onClose={() => setViewing(null)} />
    </KeyboardAvoidingView>
  );
}

type BubbleProps = {
  message: ChatMessage;
  /** Vị trí của mình, null nếu chưa biết (không ghi khoảng cách). */
  here: GeoPoint | null;
  onOpenImage: (url: string) => void;
};

function Bubble({ message, here, onOpenImage }: BubbleProps) {
  const theme = useThemeColors();
  const url = message.imageUrl;
  return (
    <View className={cn('max-w-[80%] gap-0.5', message.mine ? 'items-end self-end' : 'self-start')}>
      {url ? (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel="Ảnh trong tin nhắn, chạm để xem lớn"
          onPress={() => onOpenImage(url)}
        >
          <Image
            source={url}
            contentFit="cover"
            style={{ width: 208, height: 208, borderRadius: 16, backgroundColor: theme.border }}
          />
        </Pressable>
      ) : message.location ? (
        <LocationCard at={message.location} here={message.mine ? null : here} />
      ) : (
        <TextBubble message={message} />
      )}
      <Text className="text-caption text-stone-500 dark:text-stone-400">
        {isPending(message) ? 'Đang gửi…' : formatRelative(message.createdAt)}
      </Text>
    </View>
  );
}

/** Ảnh toàn màn hình, phóng to được; chạm một lần, nút ✕ hoặc nút Back để đóng. */
function ImageViewer({ url, onClose }: { url: string | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const theme = useThemeColors();
  return (
    <Modal visible={!!url} transparent animationType="fade" onRequestClose={onClose}>
      {/* Modal là cửa sổ riêng trên Android: cử chỉ cần root view của chính nó */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-black">
          {url ? <ZoomableImage url={url} onTap={onClose} /> : null}
          <View className="absolute right-3" style={{ top: insets.top + 8 }}>
            <IconButton icon="x" label="Đóng ảnh" color={theme.onOverlay} onPress={onClose} />
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function LocationCard({ at, here }: { at: GeoPoint; here: GeoPoint | null }) {
  const theme = useThemeColors();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Vị trí đã chia sẻ, mở trong ứng dụng bản đồ"
      onPress={() => void Linking.openURL(mapsUrl(at))}
      className="flex-row items-center gap-3 rounded-2xl bg-stone-200 px-3.5 py-3 active:opacity-70 dark:bg-stone-800"
    >
      <Icon name="map-pin" color={theme.found} />
      <View className="shrink">
        <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">
          Vị trí đã chia sẻ
        </Text>
        <Text className="text-caption text-stone-600 dark:text-stone-400">
          {here ? `Cách bạn ${formatDistance(distanceMeters(here, at))}\n` : ''}Chạm để mở bản đồ
        </Text>
      </View>
    </Pressable>
  );
}

function TextBubble({ message }: { message: ChatMessage }) {
  return (
    <View
      className={cn(
        'rounded-2xl px-3.5 py-2',
        message.mine ? 'bg-brand-700 dark:bg-brand-300' : 'bg-stone-200 dark:bg-stone-800',
      )}
    >
      <Text
        className={cn(
          'text-body',
          message.mine ? 'text-white dark:text-stone-950' : 'text-stone-900 dark:text-stone-100',
        )}
      >
        {message.body}
      </Text>
    </View>
  );
}
