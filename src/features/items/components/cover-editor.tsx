import { useMemo, useState } from 'react';
import { PanResponder, Text, View } from 'react-native';

import { Banner, Button, ErrorState, Segmented } from '@/components/ui';
import { t } from '@/i18n';

import {
  type CoverMark,
  DEFAULT_PEN_RATIO,
  fitContain,
  normalizeRect,
  PEN_RATIOS,
  penWidth,
  type Point,
  toImagePoint,
} from '../utils/cover-strokes';
import type { Photo } from '../utils/item-form-schema';
import { CoveredImage } from './covered-image';

type Props = {
  photo: Photo;
  initial?: CoverMark[];
  onDone: (marks: CoverMark[]) => void;
  onCancel: () => void;
};

type Tool = 'pen' | 'rect';
type Sketch = { marks: CoverMark[]; draft: { mark: CoverMark; start: Point } | null };

const TOOLS = (): { value: Tool; label: string }[] => [
  { value: 'pen', label: t('Bút') },
  { value: 'rect', label: t('Ô chữ nhật') },
];
const SIZES = (): { value: string; label: string }[] => [
  { value: String(PEN_RATIOS[0]), label: t('Mỏng') },
  { value: String(PEN_RATIOS[1]), label: t('Vừa') },
  { value: String(PEN_RATIOS[2]), label: t('Dày') },
];
/** Server nhận tối đa 2000 điểm mỗi nét. */
const MAX_POINTS = 2000;

/**
 * Màn vẽ che ảnh giấy tờ (13 §13.2): bút vẽ tay hoặc ô chữ nhật đen đặc, hoàn tác, xóa hết.
 * Chỉ lưu nét (tọa độ 0–1 của ảnh); server vẽ lên ảnh khi đăng tin.
 */
export function CoverEditor(props: Props) {
  // Đổi key để ảnh tải lại khi bấm Thử lại.
  const [attempt, setAttempt] = useState(0);
  return <Editor key={attempt} {...props} onRetry={() => setAttempt((a) => a + 1)} />;
}

function Editor({ photo, initial, onDone, onCancel, onRetry }: Props & { onRetry: () => void }) {
  const [failed, setFailed] = useState(false);
  const [size, setSize] = useState({ width: photo.width || 1, height: photo.height || 1 });
  const [tool, setTool] = useState<Tool>('pen');
  const [ratio, setRatio] = useState(String(DEFAULT_PEN_RATIO));
  // Nét đang vẽ nằm chung state với các nét đã xong để thả tay là gộp được bằng một lần cập nhật.
  const [sketch, setSketch] = useState<Sketch>({ marks: initial ?? [], draft: null });
  const { marks, draft } = sketch;
  const setMarks = (next: (m: CoverMark[]) => CoverMark[]) =>
    setSketch((s) => ({ ...s, marks: next(s.marks) }));
  const [box, setBox] = useState({ width: 0, height: 0 });

  const fit = useMemo(
    () => fitContain(size.width, size.height, box.width || 1, box.height || 1),
    [size, box],
  );

  const responder = useMemo(() => {
    const at = (x: number, y: number) => toImagePoint({ x, y }, fit, size.width, size.height);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const p = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        const mark: CoverMark =
          tool === 'pen'
            ? { kind: 'pen', width: penWidth(Number(ratio)), points: [p] }
            : { kind: 'rect', ...normalizeRect(p, p) };
        setSketch((s) => ({ ...s, draft: { mark, start: p } }));
      },
      onPanResponderMove: (e) => {
        const p = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        setSketch((s) => {
          if (!s.draft) return s;
          const { mark, start } = s.draft;
          if (mark.kind === 'pen' && mark.points.length >= MAX_POINTS) return s;
          const next: CoverMark =
            mark.kind === 'pen'
              ? { ...mark, points: [...mark.points, p] }
              : { kind: 'rect', ...normalizeRect(start, p) };
          return { ...s, draft: { mark: next, start } };
        });
      },
      onPanResponderRelease: () =>
        setSketch(({ marks: done, draft: d }) => ({
          // Ô chưa kéo ra (chạm một cái) thì bỏ; nét bút một điểm vẫn giữ thành một chấm tròn.
          marks:
            d && (d.mark.kind === 'pen' || (d.mark.width > 0 && d.mark.height > 0))
              ? [...done, d.mark]
              : done,
          draft: null,
        })),
      onPanResponderTerminate: () => setSketch((s) => ({ ...s, draft: null })),
    });
  }, [tool, ratio, fit, size]);

  if (failed)
    return <ErrorState message={t('Không mở được ảnh này để vẽ che.')} onRetry={onRetry} />;

  return (
    <View className="flex-1 bg-stone-950">
      <View
        className="flex-1"
        onLayout={(e) => setBox(e.nativeEvent.layout)}
        {...responder.panHandlers}
      >
        <CoveredImage
          uri={photo.uri}
          size={size}
          marks={draft ? [...marks, draft.mark] : marks}
          onSize={setSize}
          onError={() => setFailed(true)}
          style={{ flex: 1 }}
        />
      </View>
      <Banner message={t('Tô kín họ tên, số thẻ, khuôn mặt, mã vạch. Ảnh này ai cũng xem được.')} />

      <View className="gap-3 bg-stone-50 px-5 pb-6 pt-4 dark:bg-stone-950">
        <Segmented label={t('Công cụ che')} options={TOOLS()} value={tool} onChange={setTool} />
        {tool === 'pen' ? (
          <Segmented label={t('Độ dày nét')} options={SIZES()} value={ratio} onChange={setRatio} />
        ) : (
          <Text className="text-caption text-stone-500 dark:text-stone-400">
            {t('Kéo từ một góc sang góc đối diện để tạo ô đen.')}
          </Text>
        )}
        <View className="flex-row gap-2">
          <Button
            title={t('Hoàn tác')}
            variant="secondary"
            className="flex-1"
            disabled={marks.length === 0}
            onPress={() => setMarks((m) => m.slice(0, -1))}
          />
          <Button
            title={t('Xóa hết')}
            variant="secondary"
            className="flex-1"
            disabled={marks.length === 0}
            onPress={() => setMarks(() => [])}
          />
        </View>
        <View className="flex-row gap-2">
          <Button title={t('Hủy')} variant="ghost" className="flex-1" onPress={onCancel} />
          <Button
            title={t('Xong')}
            className="flex-1"
            disabled={marks.length === 0}
            accessibilityHint={t('Lưu các nét che của ảnh này')}
            onPress={() => onDone(marks)}
          />
        </View>
      </View>
    </View>
  );
}
