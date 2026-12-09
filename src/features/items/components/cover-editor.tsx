import {
  Canvas,
  drawAsImage,
  FilterMode,
  Group,
  Image as SkiaImage,
  ImageFormat,
  MipmapMode,
  Path,
  Rect,
  Skia,
  type SkImage,
  useImage,
} from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { Alert, PanResponder, Text, View } from 'react-native';

import { Banner, Button, ErrorState, LoadingState, Segmented } from '@/components/ui';

import {
  COVER_COLOR,
  type CoverMark,
  DEFAULT_PEN_RATIO,
  fitContain,
  normalizeRect,
  PEN_RATIOS,
  penWidth,
  type Point,
  toImagePoint,
} from '../utils/cover-strokes';
import { FULL_MAX, resizePlan, THUMB_MAX } from '../utils/resize-plan';

type Photo = { uri: string; width: number; height: number };

/** Bản che đã ghép vào ảnh, JPEG; cùng dạng với `prepareUpload` để gửi phần `coverFull`/`coverThumb`. */
export type CoverResult = { full: Uint8Array; thumb: Uint8Array };

type Props = {
  photo: Photo;
  onDone: (cover: CoverResult) => void;
  onCancel: () => void;
};

type Tool = 'pen' | 'rect';
type Sketch = { marks: CoverMark[]; draft: { mark: CoverMark; start: Point } | null };

const TOOLS: { value: Tool; label: string }[] = [
  { value: 'pen', label: 'Bút' },
  { value: 'rect', label: 'Ô chữ nhật' },
];
const SIZES: { value: string; label: string }[] = [
  { value: String(PEN_RATIOS[0]), label: 'Mỏng' },
  { value: String(PEN_RATIOS[1]), label: 'Vừa' },
  { value: String(PEN_RATIOS[2]), label: 'Dày' },
];
const MAX_BYTES = 1024 * 1024;
const SMOOTH = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear };

/**
 * Màn vẽ che ảnh giấy tờ (13 §13.2): bút vẽ tay hoặc ô chữ nhật đen đặc, hoàn tác, xóa hết.
 * Nét lưu theo tọa độ ảnh gốc nên bản xuất 1024/512 px khớp đúng với lúc vẽ.
 */
export function CoverEditor(props: Props) {
  // Đổi key để `useImage` đọc lại ảnh khi bấm Thử lại.
  const [attempt, setAttempt] = useState(0);
  return <Editor key={attempt} {...props} onRetry={() => setAttempt((a) => a + 1)} />;
}

function Editor({ photo, onDone, onCancel, onRetry }: Props & { onRetry: () => void }) {
  const [failed, setFailed] = useState(false);
  const image = useImage(photo.uri, () => setFailed(true));
  const [tool, setTool] = useState<Tool>('pen');
  const [ratio, setRatio] = useState(String(DEFAULT_PEN_RATIO));
  // Nét đang vẽ nằm chung state với các nét đã xong để thả tay là gộp được bằng một lần cập nhật.
  const [sketch, setSketch] = useState<Sketch>({ marks: [], draft: null });
  const { marks, draft } = sketch;
  const setMarks = (next: (m: CoverMark[]) => CoverMark[]) =>
    setSketch((s) => ({ ...s, marks: next(s.marks) }));
  const [box, setBox] = useState({ width: 0, height: 0 });
  const [saving, setSaving] = useState(false);

  // Kích thước lấy từ ảnh đã giải mã (không từ `photo`) để nét khớp đúng ảnh Skia vẽ ra.
  const imgW = image?.width() ?? photo.width;
  const imgH = image?.height() ?? photo.height;
  const fit = useMemo(
    () => fitContain(imgW, imgH, box.width || 1, box.height || 1),
    [imgW, imgH, box],
  );

  const responder = useMemo(() => {
    const at = (x: number, y: number) => toImagePoint({ x, y }, fit, imgW, imgH);
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const p = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        const mark: CoverMark =
          tool === 'pen'
            ? { kind: 'pen', width: penWidth(imgW, imgH, Number(ratio)), points: [p] }
            : { kind: 'rect', ...normalizeRect(p, p) };
        setSketch((s) => ({ ...s, draft: { mark, start: p } }));
      },
      onPanResponderMove: (e) => {
        const p = at(e.nativeEvent.locationX, e.nativeEvent.locationY);
        setSketch((s) => {
          if (!s.draft) return s;
          const { mark, start } = s.draft;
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
  }, [tool, ratio, fit, imgW, imgH]);

  const finish = async () => {
    if (!image) return;
    setSaving(true);
    try {
      onDone(await exportCover(image, marks));
    } catch {
      Alert.alert('Chưa xuất được ảnh', 'Thử bấm Xong lại, hoặc chọn ảnh khác.');
    } finally {
      setSaving(false);
    }
  };

  if (failed) return <ErrorState message="Không mở được ảnh này để vẽ che." onRetry={onRetry} />;
  if (!image) return <LoadingState />;

  return (
    <View className="flex-1 bg-stone-950">
      <View
        className="flex-1"
        onLayout={(e) => setBox(e.nativeEvent.layout)}
        {...responder.panHandlers}
      >
        {box.width > 0 ? (
          <Canvas style={{ width: box.width, height: box.height }} pointerEvents="none">
            <Group
              transform={[{ translateX: fit.dx }, { translateY: fit.dy }, { scale: fit.scale }]}
            >
              <CoverScene image={image} marks={draft ? [...marks, draft.mark] : marks} />
            </Group>
          </Canvas>
        ) : null}
      </View>
      <Banner message="Tô kín họ tên, số thẻ, khuôn mặt, mã vạch. Ảnh này ai cũng xem được." />

      <View className="gap-3 bg-stone-50 px-5 pb-6 pt-4 dark:bg-stone-950">
        <Segmented label="Công cụ che" options={TOOLS} value={tool} onChange={setTool} />
        {tool === 'pen' ? (
          <Segmented label="Độ dày nét" options={SIZES} value={ratio} onChange={setRatio} />
        ) : (
          <Text className="text-caption text-stone-500 dark:text-stone-400">
            Kéo từ một góc sang góc đối diện để tạo ô đen.
          </Text>
        )}
        <View className="flex-row gap-2">
          <Button
            title="Hoàn tác"
            variant="secondary"
            className="flex-1"
            disabled={marks.length === 0 || saving}
            onPress={() => setMarks((m) => m.slice(0, -1))}
          />
          <Button
            title="Xóa hết"
            variant="secondary"
            className="flex-1"
            disabled={marks.length === 0 || saving}
            onPress={() => setMarks(() => [])}
          />
        </View>
        <View className="flex-row gap-2">
          <Button
            title="Hủy"
            variant="ghost"
            className="flex-1"
            disabled={saving}
            onPress={onCancel}
          />
          <Button
            title="Xong"
            className="flex-1"
            loading={saving}
            disabled={marks.length === 0}
            accessibilityHint="Lưu bản ảnh đã che để đăng"
            onPress={() => void finish()}
          />
        </View>
      </View>
    </View>
  );
}

/** Ảnh gốc + các nét, vẽ theo tọa độ ảnh. Dùng chung cho màn hình và bản xuất để hai bên khớp nhau. */
function CoverScene({ image, marks }: { image: SkImage; marks: CoverMark[] }) {
  return (
    <>
      <SkiaImage
        image={image}
        x={0}
        y={0}
        width={image.width()}
        height={image.height()}
        sampling={SMOOTH}
      />
      {marks.map((m, i) =>
        m.kind === 'rect' ? (
          <Rect key={i} x={m.x} y={m.y} width={m.width} height={m.height} color={COVER_COLOR} />
        ) : (
          <Path
            key={i}
            path={toPath(m.points)}
            style="stroke"
            strokeWidth={m.width}
            strokeCap="round"
            strokeJoin="round"
            color={COVER_COLOR}
          />
        ),
      )}
    </>
  );
}

function toPath(points: Point[]) {
  const b = Skia.PathBuilder.Make();
  b.moveTo(points[0].x, points[0].y);
  // Một điểm (chạm rồi nhấc) vẫn cần một đoạn dài 0 để đầu tròn vẽ ra chấm.
  for (const p of points.length > 1 ? points.slice(1) : points) b.lineTo(p.x, p.y);
  return b.detach();
}

/** Ghép nét vào ảnh rồi xuất JPEG: bản lớn cạnh dài 1024 px, bản nhỏ 512 px thu từ bản đã che. */
async function exportCover(image: SkImage, marks: CoverMark[]): Promise<CoverResult> {
  const w = image.width();
  const h = image.height();
  const fullSize = resizePlan(w, h, FULL_MAX);
  const full = await drawAsImage(
    <Group transform={[{ scaleX: fullSize.width / w }, { scaleY: fullSize.height / h }]}>
      <CoverScene image={image} marks={marks} />
    </Group>,
    fullSize,
  );
  if (!full) throw new Error('Không vẽ được bản che');
  const thumbSize = resizePlan(fullSize.width, fullSize.height, THUMB_MAX);
  const thumb = await drawAsImage(
    <SkiaImage image={full} x={0} y={0} {...thumbSize} sampling={SMOOTH} />,
    thumbSize,
  );
  if (!thumb) throw new Error('Không vẽ được bản che nhỏ');
  // Chất lượng như `prepareUpload` (0,8 / 0,7).
  return { full: toJpeg(full, 80), thumb: toJpeg(thumb, 70) };
}

/** JPEG ≤ 1 MB như ảnh thường; quá thì hạ chất lượng một lần. */
function toJpeg(image: SkImage, quality: number) {
  // Ảnh vẽ bằng GPU: chép về bộ nhớ CPU trước khi mã hóa.
  const cpu = image.makeNonTextureImage() ?? image;
  let bytes = cpu.encodeToBytes(ImageFormat.JPEG, quality);
  if (bytes.length > MAX_BYTES) bytes = cpu.encodeToBytes(ImageFormat.JPEG, 50);
  if (bytes.length === 0 || bytes.length > MAX_BYTES) throw new Error('Ảnh che quá lớn');
  return bytes;
}
