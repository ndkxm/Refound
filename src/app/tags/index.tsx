import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';

import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  Header,
  Icon,
  LoadingState,
  SectionLabel,
  TextField,
  useThemeColors,
} from '@/components/ui';
import { useCreateTag, useTags } from '@/features/tags/hooks/use-tags';
import { t } from '@/i18n';
import { formatRelative } from '@/lib/format-time';
import type { Tag } from '@/types/api';

/** "Nhãn QR của tôi" (FR-TAG-01): tạo nhãn cho món đồ hay mang theo, xem nhãn nào đã có người quét. */
export default function TagsScreen() {
  const theme = useThemeColors();
  const tags = useTags();
  const create = useCreateTag();
  const [label, setLabel] = useState('');
  const trimmed = label.trim();

  const submit = () =>
    create.mutate(trimmed, {
      onSuccess: (tag) => {
        setLabel('');
        router.push(`/tags/${tag.id}`);
      },
      onError: (e) => Alert.alert(t('Chưa tạo được nhãn'), e.message),
    });

  const header = (
    <View className="gap-4 pb-2">
      <Text className="text-body text-stone-600 dark:text-stone-400">
        {t(
          'In nhãn và dán lên đồ hay mang theo. Ai nhặt được chỉ cần quét là nhắn được cho bạn, không ai thấy tên hay số điện thoại của nhau.',
        )}
      </Text>
      <TextField
        label={t('Tên món đồ')}
        hint={t('Chỉ bạn thấy tên này, người quét không thấy.')}
        placeholder={t('Ví dụ: Balo xanh, chìa khóa xe')}
        value={label}
        onChangeText={setLabel}
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={() => trimmed.length >= 2 && submit()}
      />
      <Button
        title={t('Tạo nhãn')}
        icon={<Icon name="plus" size={20} color={theme.onSolid} />}
        loading={create.isPending}
        disabled={trimmed.length < 2}
        onPress={submit}
      />
      <SectionLabel>{t('Nhãn của tôi')}</SectionLabel>
    </View>
  );

  return (
    <View className="flex-1 bg-stone-50 dark:bg-stone-950">
      <Header title={t('Nhãn QR của tôi')} />
      <FlatList
        data={tags.data ?? []}
        keyExtractor={(t) => t.id}
        renderItem={({ item }) => <TagRow tag={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          tags.isPending ? (
            <LoadingState />
          ) : tags.isError ? (
            <ErrorState message={tags.error.message} onRetry={() => void tags.refetch()} />
          ) : (
            <EmptyState
              title={t('Chưa có nhãn nào')}
              hint={t('Tạo nhãn đầu tiên cho món đồ bạn sợ làm rơi nhất.')}
              icon="qr-code"
            />
          )
        }
        contentContainerClassName="gap-3 p-4 pb-8"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={tags.isRefetching}
            onRefresh={() => void tags.refetch()}
            colors={[theme.spinner]}
          />
        }
      />
    </View>
  );
}

function TagRow({ tag }: { tag: Tag }) {
  const theme = useThemeColors();
  const scanned =
    tag.scanCount === 0 || !tag.lastScanAt
      ? t('Chưa ai quét')
      : t('Đã quét {0} lần · gần nhất {1}', tag.scanCount, formatRelative(tag.lastScanAt));
  return (
    <Card
      onPress={() => router.push(`/tags/${tag.id}`)}
      accessibilityLabel={`${tag.label}. ${scanned}`}
      className="flex-row items-center gap-4"
    >
      <Icon name="qr-code" color={tag.scanCount > 0 ? theme.lost : theme.found} />
      <View className="flex-1 gap-0.5">
        <Text className="text-body font-semibold text-stone-900 dark:text-stone-100">
          {tag.label}
        </Text>
        <Text className="text-label text-stone-500 dark:text-stone-400">{scanned}</Text>
      </View>
      <Icon name="chevron-right" size={20} color={theme.muted} />
    </Card>
  );
}
