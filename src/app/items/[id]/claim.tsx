import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button, Card, Header, Screen, TextField } from '@/components/ui';
import { useQuestion, useSubmitClaim } from '@/features/claims/hooks/use-claims';
import { t, trUserText } from '@/i18n';

const MAX_ANSWER = 200;

/**
 * "Đây là đồ của tôi" (FR-CLAIM-01): trả lời câu hỏi kín của người nhặt. Đáp án đúng không bao giờ gửi về app;
 * người nhặt tự xem câu trả lời và quyết (BR-03).
 */
export default function ClaimItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const question = useQuestion(id);
  const submit = useSubmitClaim(id);
  const [answer, setAnswer] = useState('');
  const trimmed = answer.trim();

  const send = () =>
    submit.mutate(
      { answer: trimmed },
      {
        onSuccess: (claim) =>
          router.replace({ pathname: '/claims/[id]', params: { id: claim.id } }),
      },
    );

  return (
    <>
      <Header title={t('Đây là đồ của tôi')} back="close" />
      <Screen
        edges={['bottom']}
        loading={question.isPending}
        error={question.error}
        onRetry={() => void question.refetch()}
      >
        <KeyboardAwareScrollView contentContainerStyle={{ gap: 20, padding: 16 }} bottomOffset={24}>
          <Card>
            <Text className="text-label text-stone-500 dark:text-stone-400">
              {t('Câu hỏi của người nhặt được')}
            </Text>
            <Text className="pt-1 text-body font-semibold text-stone-900 dark:text-stone-100">
              {trUserText(question.data?.question ?? '')}
            </Text>
          </Card>
          <TextField
            label={t('Câu trả lời của bạn')}
            value={answer}
            onChangeText={setAnswer}
            maxLength={MAX_ANSWER}
            showCount
            multiline
            error={submit.error?.message}
            hint={t('Người nhặt được sẽ đọc câu trả lời và quyết định trả đồ cho bạn hay không.')}
          />
          <View className="gap-2">
            <Button
              title={t('Gửi yêu cầu')}
              size="lg"
              disabled={!trimmed}
              loading={submit.isPending}
              onPress={send}
            />
            <Text className="text-center text-caption text-stone-500 dark:text-stone-400">
              {t('Trả lời sai nhiều lần thì bạn sẽ không gửi tiếp được cho tin này.')}
            </Text>
          </View>
        </KeyboardAwareScrollView>
      </Screen>
    </>
  );
}
