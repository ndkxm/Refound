package com.refound.matching.eval;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.json.JsonMapper;
import com.refound.common.GeoPoint;
import com.refound.item.domain.ItemType;
import com.refound.item.domain.LocationRounding;
import com.refound.matching.domain.EmbeddingText;
import com.refound.matching.domain.MatchScorer;
import com.refound.matching.domain.MatchWeights;
import com.refound.matching.infrastructure.EmbeddingClient;
import com.refound.matching.infrastructure.EmbeddingClient.Input;
import com.refound.matching.infrastructure.GeminiEmbeddingClient;
import com.refound.matching.infrastructure.SearchRepository;
import com.refound.matching.seed.EvalDataset;
import com.refound.matching.seed.JpegResize;
import com.refound.matching.seed.VectorCache;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.springframework.web.client.RestClient;

/**
 * Đo độ chính xác đối chiếu trên bộ mẫu (04 §4.6, FR-MATCH-05): {@code ./mvnw test -Dgroups=eval}.
 * Bốn dòng đầu chỉ dùng cosine; phần sau chấm đủ nội dung, vị trí, thời gian, danh mục bằng {@link MatchScorer} như đối
 * chiếu nền và đếm số cặp được lưu / báo. Vector lưu ở {@code eval/cache-<model>.json}; thiếu vector thì cần
 * {@code GEMINI_API_KEY}. Test chỉ in số, không chặn build.
 */
@Tag("eval")
@EnabledIfSystemProperty(named = "refound.groups", matches = ".*eval.*")
class MatchingEvalTest {

    static final Path DIR = Path.of("src/test/resources/eval");
    static final String MODEL = "gemini-embedding-2";

    /** Vector của một tin: chữ dạng tài liệu kèm mô tả ảnh, như không kèm (tin không ảnh), chữ dạng truy vấn, ảnh. */
    record Vectors(float[] text, float[] plain, float[] query, List<float[]> images) {}

    @Test
    void report() throws Exception {
        Assumptions.assumeTrue(EvalDataset.exists(DIR), "Chưa có " + DIR.resolve(EvalDataset.FILE));
        ObjectMapper json = JsonMapper.builder().findAndAddModules().build();
        EvalDataset data = EvalDataset.load(DIR, json);
        Map<String, Cat> cats = categories();
        checkDataset(data, cats);

        // Gom mọi đầu vào cần embed, gọi một lượt qua cache
        Map<String, List<Input>> inputs = new LinkedHashMap<>();
        for (EvalDataset.Item it : data.items()) {
            Cat c = cats.get(it.category());
            List<Input> in = new ArrayList<>();
            in.add(new Input.Text(EmbeddingText.forItem(c.name(), it.description(), it.aiCaption())));
            in.add(new Input.Text(EmbeddingText.forItem(c.name(), it.description(), null)));
            in.add(new Input.Text(EmbeddingText.forQuery(it.description())));
            if (!c.sensitive()) {
                for (String img : it.images()) {
                    in.add(new Input.Image(JpegResize.maxSide(data.image(img), 512)));
                }
            }
            inputs.put(it.id(), in);
        }
        VectorCache cache = VectorCache.load(DIR, MODEL, json);
        List<Input> all = inputs.values().stream().flatMap(List::stream).toList();
        boolean complete = all.stream().allMatch(i -> cache.get(i).isPresent());
        String key = System.getenv("GEMINI_API_KEY");
        Assumptions.assumeTrue(complete || (key != null && !key.isBlank()),
                "Cache thiếu vector: đặt GEMINI_API_KEY để tính (tốn khoảng " + all.size() + " phần đầu vào)");
        EmbeddingClient gemini = complete ? null : new GeminiEmbeddingClient(RestClient.builder(),
                "https://generativelanguage.googleapis.com/v1beta", key, MODEL);
        try {
            cache.getOrEmbed(all, gemini);
        } finally {
            // Gói free giới hạn 100 phần/phút: lỗi 429 giữa chừng vẫn giữ các lô đã xong, chạy lại chỉ tính phần còn thiếu
            cache.saveIfChanged(json);
        }

        Map<String, Vectors> v = new HashMap<>();
        inputs.forEach((id, in) -> {
            List<float[]> out = in.stream().map(i -> cache.get(i).orElseThrow()).toList();
            v.put(id, new Vectors(out.get(0), out.get(1), out.get(2), out.subList(3, out.size())));
        });

        List<EvalDataset.Item> found = data.items().stream().filter(EvalDataset.Item::found).toList();
        List<EvalDataset.Item> lost = data.items().stream().filter(i -> !i.found()).toList();

        StringBuilder out = new StringBuilder("\n=== Đánh giá đối chiếu (").append(MODEL).append(", ")
                .append(found.size()).append(" found, ").append(lost.size()).append(" lost) ===\n");
        out.append(String.format("%-28s %4s %7s %7s %7s%n", "Nhóm", "n", "top-1", "top-5", "MRR"));
        row(out, "chữ↔chữ", lost, found, (q, f) -> List.of(cos(v.get(q.id()).query(), v.get(f.id()).text())));
        row(out, "chữ↔ảnh", lost, found, (q, f) -> v.get(f.id()).images().stream()
                .map(img -> cos(v.get(q.id()).query(), img)).toList());
        row(out, "ảnh↔ảnh", lost, found, (q, f) -> {
            List<Double> s = new ArrayList<>();
            v.get(q.id()).images().forEach(a -> v.get(f.id()).images().forEach(b -> s.add(cos(a, b))));
            return s;
        });
        BiFunction<EvalDataset.Item, EvalDataset.Item, List<Double>> combined = (q, f) -> {
            List<float[]> qs = new ArrayList<>(v.get(q.id()).images());
            qs.add(v.get(q.id()).query());
            List<float[]> fs = new ArrayList<>(v.get(f.id()).images());
            fs.add(v.get(f.id()).text());
            List<Double> s = new ArrayList<>();
            qs.forEach(a -> fs.forEach(b -> s.add(cos(a, b))));
            return s;
        };
        row(out, "kết hợp (max, như /search)", lost, found, combined);

        // Phân bố cosine của cặp đúng / sai để chọn c0, c1 (H01)
        spread(out, "tìm kiếm", lost, found, (q, f) -> max(combined.apply(q, f)));

        // Đối chiếu nền: EmbeddingJob embed cả hai tin dạng tài liệu, không phải dạng câu truy vấn như /search
        BiFunction<EvalDataset.Item, EvalDataset.Item, Double> textOnly = (q, f) -> {
            List<Double> s = new ArrayList<>(List.of(cos(v.get(q.id()).plain(), v.get(f.id()).text())));
            v.get(f.id()).images().forEach(b -> s.add(cos(v.get(q.id()).plain(), b)));
            return max(s);
        };
        BiFunction<EvalDataset.Item, EvalDataset.Item, Double> withImage = (q, f) -> {
            List<Double> s = new ArrayList<>(List.of(cos(v.get(q.id()).text(), v.get(f.id()).text())));
            v.get(f.id()).images().forEach(b -> s.add(cos(v.get(q.id()).text(), b)));
            v.get(q.id()).images().forEach(a -> {
                s.add(cos(a, v.get(f.id()).text()));
                v.get(f.id()).images().forEach(b -> s.add(cos(a, b)));
            });
            return max(s);
        };
        spread(out, "đối chiếu nền", lost, found, withImage);
        fullScore(out, "tin mất có ảnh", lost, found, cats, withImage);
        fullScore(out, "tin mất chỉ có chữ", lost, found, cats, textOnly);
        List<Long> ms = new ArrayList<>(cache.callMillis());
        ms.sort(null);
        out.append(ms.isEmpty()
                ? "Gemini: 0 request (đủ vector trong cache)\n"
                : String.format("Gemini: %d request, p50 %d ms (lô ≤ 50 phần)%n", ms.size(), ms.get(ms.size() / 2)));
        System.out.println(out);
    }

    /** Chấm như đối chiếu nền (04 §4.2, §4.4): lọc cứng, điểm tổng, ngưỡng lưu, điều kiện báo. */
    private static void fullScore(StringBuilder out, String name, List<EvalDataset.Item> lost, List<EvalDataset.Item> found,
            Map<String, Cat> cats, BiFunction<EvalDataset.Item, EvalDataset.Item, Double> cosine) {
        MatchWeights w = MatchWeights.DEFAULT;
        List<Integer> ranks = new ArrayList<>();
        List<Integer> contextRanks = new ArrayList<>();
        int[] stored = new int[2]; // [đúng, sai]
        int[] notified = new int[2];
        int filtered = 0;
        StringBuilder notes = new StringBuilder();
        for (EvalDataset.Item q : lost) {
            Map<String, Double> scores = new HashMap<>();
            Map<String, Double> context = new HashMap<>();
            for (EvalDataset.Item f : found) {
                boolean right = f.id().equals(q.expectedFoundId());
                double meters = meters(q, f);
                double hours = Duration.between(q.happenedAt(), f.happenedAt()).toMinutes() / 60.0;
                if (meters > SearchRepository.MAX_DISTANCE_M || hours < -24) { // lọc cứng 4.2
                    filtered++;
                    if (right) {
                        notes.append(String.format("  bỏ sót %s–%s: bị lọc cứng%n", q.id(), f.id()));
                    }
                    continue;
                }
                MatchScorer.Category lc = new MatchScorer.Category(q.category(), cats.get(q.category()).group());
                MatchScorer.Category fc = new MatchScorer.Category(f.category(), cats.get(f.category()).group());
                double cos = cosine.apply(q, f);
                MatchScorer.Score s = MatchScorer.score(
                        new MatchScorer.Input(cos, meters, q.radiusM(), hours, lc, fc), w);
                scores.put(f.id(), s.total());
                context.put(f.id(), MatchScorer.score(
                        new MatchScorer.Input(null, meters, q.radiusM(), hours, lc, fc), w).total());
                if (s.total() >= w.storeThreshold()) {
                    stored[right ? 0 : 1]++;
                }
                boolean notify = MatchScorer.shouldNotify(s, w);
                if (notify) {
                    notified[right ? 0 : 1]++;
                }
                if (notify != right) {
                    MatchScorer.Components c = s.components();
                    notes.append(String.format("  %s %s–%s: S %.3f (cos %.3f · v %.2f · d %.2f · t %.2f · c %.1f)%n",
                            right ? "bỏ sót" : "báo nhầm", q.id(), f.id(), s.total(), cos, c.v(), c.d(), c.t(), c.c()));
                }
            }
            // đáp án bị lọc cứng thì rank = 0, tính là trượt
            ranks.add(RankingMetrics.rank(scores, q.expectedFoundId()));
            contextRanks.add(RankingMetrics.rank(context, q.expectedFoundId()));
        }
        int wrongPairs = lost.size() * (found.size() - 1);
        out.append(String.format("%nChấm đủ bốn thành phần, %s (MatchWeights.DEFAULT, lọc cứng bỏ %d/%d cặp):%n", name,
                filtered, lost.size() * found.size()));
        line(out, "điểm tổng S", ranks);
        line(out, "S không có nội dung (v = 0)", contextRanks);
        out.append(String.format("Lưu (S ≥ %.2f): %d/%d cặp đúng, %d/%d cặp sai%n", w.storeThreshold(), stored[0],
                lost.size(), stored[1], wrongPairs));
        out.append(String.format("Báo khớp:       %d/%d cặp đúng, %d/%d cặp sai%n%s%n", notified[0], lost.size(),
                notified[1], wrongPairs, notes));
    }

    /** Server đo tới vị trí công khai (tin nhặt làm tròn ~110 m, BR-11), nên ở đây cũng vậy. Haversine. */
    private static double meters(EvalDataset.Item lost, EvalDataset.Item found) {
        GeoPoint a = new GeoPoint(lost.lat(), lost.lng());
        GeoPoint b = LocationRounding.publicLocation(ItemType.FOUND, new GeoPoint(found.lat(), found.lng()));
        double sLat = Math.sin(Math.toRadians(b.lat() - a.lat()) / 2);
        double sLng = Math.sin(Math.toRadians(b.lng() - a.lng()) / 2);
        double h = sLat * sLat + Math.cos(Math.toRadians(a.lat())) * Math.cos(Math.toRadians(b.lat())) * sLng * sLng;
        return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
    }

    private static void row(StringBuilder out, String name, List<EvalDataset.Item> lost, List<EvalDataset.Item> found,
            BiFunction<EvalDataset.Item, EvalDataset.Item, List<Double>> pairScores) {
        List<Integer> ranks = new ArrayList<>();
        for (EvalDataset.Item q : lost) {
            Map<String, Double> scores = new HashMap<>();
            for (EvalDataset.Item f : found) {
                pairScores.apply(q, f).stream().mapToDouble(Double::doubleValue).max()
                        .ifPresent(s -> scores.put(f.id(), s));
            }
            if (scores.containsKey(q.expectedFoundId())) { // nhóm không áp dụng (không có ảnh) thì bỏ truy vấn
                ranks.add(RankingMetrics.rank(scores, q.expectedFoundId()));
            }
        }
        line(out, name, ranks);
    }

    private static void line(StringBuilder out, String name, List<Integer> ranks) {
        RankingMetrics m = RankingMetrics.of(ranks);
        out.append(String.format("%-28s %4d %6.1f%% %6.1f%% %7.3f%n", name, m.n(), m.top1() * 100, m.top5() * 100, m.mrr()));
    }

    private static double max(List<Double> xs) {
        return xs.stream().mapToDouble(Double::doubleValue).max().orElseThrow();
    }

    private static void spread(StringBuilder out, String name, List<EvalDataset.Item> lost,
            List<EvalDataset.Item> found, BiFunction<EvalDataset.Item, EvalDataset.Item, Double> cosine) {
        List<Double> right = new ArrayList<>();
        List<Double> wrong = new ArrayList<>();
        for (EvalDataset.Item q : lost) {
            for (EvalDataset.Item f : found) {
                (f.id().equals(q.expectedFoundId()) ? right : wrong).add(cosine.apply(q, f));
            }
        }
        out.append(String.format("%nCosine %s, cặp đúng: %s%nCosine %s, cặp sai:  %s%n", name, spread(right), name,
                spread(wrong)));
    }

    private static String spread(List<Double> xs) {
        if (xs.isEmpty()) {
            return "(không có)";
        }
        List<Double> s = new ArrayList<>(xs);
        s.sort(null);
        return String.format("min %.3f · p10 %.3f · p50 %.3f · p90 %.3f · max %.3f", s.getFirst(),
                s.get(s.size() / 10), s.get(s.size() / 2), s.get(s.size() * 9 / 10), s.getLast());
    }

    static double cos(float[] a, float[] b) {
        double dot = 0;
        double na = 0;
        double nb = 0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            na += a[i] * a[i];
            nb += b[i] * b[i];
        }
        return dot / Math.sqrt(na * nb);
    }

    private static void checkDataset(EvalDataset data, Map<String, Cat> cats) {
        List<String> ids = data.items().stream().map(EvalDataset.Item::id).toList();
        assertThat(ids).as("id trùng").doesNotHaveDuplicates();
        List<String> foundIds = data.items().stream().filter(EvalDataset.Item::found).map(EvalDataset.Item::id).toList();
        for (EvalDataset.Item it : data.items()) {
            assertThat(it.type()).as(it.id() + ".type").isIn("found", "lost");
            assertThat(cats).as(it.id() + ".category").containsKey(it.category());
            assertThat(it.description().strip().length()).as(it.id() + ".description 5–1000").isBetween(5, 1000);
            assertThat(it.images()).as(it.id() + ".images tối đa 4").hasSizeLessThanOrEqualTo(4);
            it.images().forEach(img -> assertThat(DIR.resolve("images").resolve(img)).as(it.id()).exists());
            if (it.found()) {
                assertThat(it.images()).as(it.id() + ": tin found cần ảnh").isNotEmpty();
            } else {
                assertThat(foundIds).as(it.id() + ".expectedFoundId").contains(it.expectedFoundId());
            }
        }
    }

    record Cat(String name, String group, boolean sensitive) {}

    /** Đọc danh mục từ migration P0 (nguồn duy nhất), để chữ embed giống hệt server và lệnh --seed. */
    private static Map<String, Cat> categories() throws Exception {
        String sql = Files.readString(Path.of("src/main/resources/db/migration/V202611230900__core_p0.sql"));
        Matcher m = Pattern.compile("\\('(\\w+)',\\s*'([^']+)',\\s*'(\\w+)',\\s*(true|false)\\)").matcher(sql);
        Map<String, Cat> out = new HashMap<>();
        while (m.find()) {
            out.put(m.group(1), new Cat(m.group(2), m.group(3), Boolean.parseBoolean(m.group(4))));
        }
        assertThat(out).hasSize(14);
        return out;
    }
}
