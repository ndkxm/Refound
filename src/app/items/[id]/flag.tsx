import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button, Chip, Header, TextField } from '@/components/ui';
import { useReportItem } from '@/features/moderation/hooks/use-moderation';
import { type Msg, t } from '@/i18n';

/** Server nhận và lưu câu tiếng Việt; chỉ nhãn trên nút đổi theo ngôn ngữ. */
const REASONS: Msg[] = ['Lừa đảo', 'Nội dung không phù hợp', 'Tin rác, đăng trùng', 'Khác'];

/** Báo cáo tin vi phạm (FR-ITEM-06): 3 người khác nhau báo cáo thì tin tạm ẩn chờ quản trị viên. */
export default function FlagItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const report = useReportItem(id);
  const [reason, setReason] = useState<string | null>(null);
  const [detail, setDetail] = useState('');
  const text = [reason, detail.trim()].filter(Boolean).join(': ');

  const send = () =>
    report.mutate(text, {
      onSuccess: () => {
        Alert.alert(t('Đã gửi báo cáo'), t('Cảm ơn bạn. Quản trị viên sẽ xem xét.'));
        router.back();
      },
      onError: (e) => Alert.alert(t('Chưa gửi được'), e.message),
    });

  return (
    <>
      <Header title={t('Báo cáo tin')} back="close" />
      <KeyboardAwareScrollView
        className="flex-1 bg-stone-50 dark:bg-stone-950"
        contentContainerStyle={{ gap: 20, padding: 16 }}
        bottomOffset={24}
      >
        <View className="gap-2">
          <Text className="text-label font-medium text-stone-800 dark:text-stone-200">
            {t('Tin này có vấn đề gì?')}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {REASONS.map((r) => (
              <Chip key={r} label={t(r)} selected={reason === r} onPress={() => setReason(r)} />
            ))}
          </View>
        </View>
        <TextField
          label={t('Mô tả thêm (không bắt buộc)')}
          value={detail}
          onChangeText={setDetail}
          maxLength={400}
          showCount
          multiline
        />
        <Button
          title={t('Gửi báo cáo')}
          variant="danger"
          disabled={!reason}
          loading={report.isPending}
          onPress={send}
        />
      </KeyboardAwareScrollView>
    </>
  );
}
