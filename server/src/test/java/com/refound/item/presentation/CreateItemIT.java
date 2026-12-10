package com.refound.item.presentation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.refound.common.JpegTest;
import com.refound.item.domain.ImageHashTest;
import com.refound.support.FakeStorage;
import com.refound.support.IntegrationTest;
import com.refound.support.TestUsers;
import com.refound.support.TestUsers.TestUser;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.mock.web.MockPart;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

/** P0-05: {@code POST /items} (I1, BR-09, BR-11, BR-13, ADR-06, 7.3) và {@code GET /categories}. */
@IntegrationTest
class CreateItemIT {

    static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 1, 2, 3};

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Autowired
    TestUsers users;

    @Autowired
    FakeStorage storage;

    @Autowired
    JdbcTemplate jdbc;

    @Test
    void foundItemWithImagesIsStoredWithRoundedPublicLocation() throws Exception {
        TestUser a = users.a();
        String body = create(a, found(), 2)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("found"))
                .andExpect(jsonPath("$.status").value("open"))
                .andExpect(jsonPath("$.authorId").value(a.id().toString()))
                .andExpect(jsonPath("$.description").value("Ví da nâu, có thẻ xe"))
                .andExpect(jsonPath("$.exactLocation.lat").value(10.8705))
                .andExpect(jsonPath("$.exactLocation.lng").value(106.8035))
                .andExpect(jsonPath("$.publicLocation.lat").value(10.871))
                .andExpect(jsonPath("$.publicLocation.lng").value(106.804))
                .andExpect(jsonPath("$.radiusM").doesNotExist())
                .andExpect(jsonPath("$.embeddingStatus").value("pending"))
                .andExpect(jsonPath("$.images.length()").value(2))
                .andExpect(jsonPath("$.images[1].position").value(1))
                .andExpect(jsonPath("$.answer").doesNotExist())
                .andExpect(jsonPath("$.question").doesNotExist())
                .andReturn().getResponse().getContentAsString();

        UUID id = UUID.fromString(json.readTree(body).get("id").asText());
        assertThat(json.readTree(body).get("happenedAt").asText()).endsWith("+07:00"); // BR-12
        assertThat(json.readTree(body).at("/images/0/thumbUrl").asText())
                .isEqualTo("https://storage.test/items/" + id + "/0_thumb.jpg");
        assertThat(storage.file("items/" + id + "/1.jpg")).isEqualTo(JPEG);

        // kinh độ/vĩ độ không bị đảo khi ghi geography (st_makepoint(lng, lat))
        Map<String, Object> row = jdbc.queryForMap(
                "select st_y(location::geometry) lat, st_x(location::geometry) lng, st_y(public_location::geometry) plat, "
                        + "embedding_status, embedding_attempts from refound.items where id = ?", id);
        assertThat(row).containsEntry("lat", 10.8705).containsEntry("lng", 106.8035).containsEntry("plat", 10.871)
                .containsEntry("embedding_status", "pending").containsEntry("embedding_attempts", 0);
        assertThat(jdbc.queryForMap("select question, answer from refound.verification_secrets where item_id = ?", id))
                .containsEntry("question", "Trong ví có gì?").containsEntry("answer", "Thẻ xe");
    }

    @Test
    void lostItemWithoutImagesKeepsExactAreaPublic() throws Exception {
        create(users.a(), lost(), 0)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("lost"))
                .andExpect(jsonPath("$.publicLocation.lat").value(10.870345))
                .andExpect(jsonPath("$.radiusM").value(200))
                .andExpect(jsonPath("$.images.length()").value(0));
    }

    /** RN FormData gửi phần chuỗi không có Content-Type; Spring phải đọc được, kể cả tiếng Việt. */
    @Test
    void dataPartWithoutContentTypeIsAccepted() throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/v1/items");
        req.part(new MockPart("data", json.writeValueAsBytes(lost())));
        mvc.perform(req.header("Authorization", users.a().bearer()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.description").value("Tai nghe trắng, hộp sứt góc"));
    }

    @Test
    void invalidDataListsEveryField() throws Exception {
        Map<String, Object> bad = new LinkedHashMap<>();
        bad.put("type", "found");
        bad.put("category", "khong-co");
        bad.put("description", "abc");
        bad.put("happenedAt", OffsetDateTime.now(ZoneOffset.ofHours(7)).plusDays(1).toString());
        bad.put("location", Map.of("lat", 10.87)); // thiếu lng: không được coi là 0
        bad.put("radiusM", 100);
        create(users.a(), bad, 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[*].field").value(org.hamcrest.Matchers.containsInAnyOrder(
                        "category", "description", "happenedAt", "location", "radiusM", "full", "question", "answer")));
    }

    @Test
    void malformedJsonIs400() throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/v1/items");
        req.part(new MockPart("data", "{khong phai json".getBytes(StandardCharsets.UTF_8)));
        mvc.perform(req.header("Authorization", users.a().bearer()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        mvc.perform(multipart("/api/v1/items").header("Authorization", users.a().bearer()))
                .andExpect(status().isBadRequest()); // thiếu phần data
    }

    @Test
    void lostSensitiveItemCannotHaveImages() throws Exception {
        Map<String, Object> card = lost();
        card.put("category", "student_card");
        create(users.a(), card, 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("full"));
    }

    @Test
    void imagesMustBeRealJpegPairs() throws Exception {
        TestUser a = users.a();
        MockMultipartHttpServletRequestBuilder png = request(a, found());
        png.file(new MockMultipartFile("full", "a.jpg", "image/jpeg", "\u0089PNG....".getBytes(StandardCharsets.ISO_8859_1)));
        png.file(new MockMultipartFile("thumb", "a.jpg", "image/jpeg", JPEG));
        mvc.perform(png).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("full[0]"));

        MockMultipartHttpServletRequestBuilder unpaired = request(a, found());
        unpaired.file(new MockMultipartFile("full", "a.jpg", "image/jpeg", JPEG));
        mvc.perform(unpaired).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("thumb"));

        create(a, found(), 5).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("full"));

        // ảnh nhỏ hơn 1 MB nhưng khai 3000 px: không giải nén, báo lỗi đúng ảnh
        MockMultipartHttpServletRequestBuilder huge = request(a, found());
        huge.file(new MockMultipartFile("full", "a.jpg", "image/jpeg", JPEG));
        huge.file(new MockMultipartFile("thumb", "a.jpg", "image/jpeg", JpegTest.blank(3000, 10)));
        mvc.perform(huge).andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("thumb[0]"));
    }

    @Test
    void imageOver1MbIs413() throws Exception {
        MockMultipartHttpServletRequestBuilder req = request(users.a(), found());
        req.file(new MockMultipartFile("full", "a.jpg", "image/jpeg", Arrays.copyOf(JPEG, 1024 * 1024 + 1)));
        req.file(new MockMultipartFile("thumb", "a.jpg", "image/jpeg", JPEG));
        mvc.perform(req).andExpect(status().isPayloadTooLarge()).andExpect(jsonPath("$.code").value("PAYLOAD_TOO_LARGE"));
    }

    /** BR-09: tin thứ 11 trong 24 giờ → 429 kèm thời gian chờ; tin cũ hơn 24 giờ và tin đã xóa vẫn tính đúng. */
    @Test
    void eleventhItemIn24HoursIsRateLimited() throws Exception {
        TestUser a = users.a();
        Instant now = Instant.now();
        insertItemCreatedAt(a.id(), now.minus(25, ChronoUnit.HOURS)); // ngoài cửa sổ
        for (int h = 1; h <= 9; h++) {
            insertItemCreatedAt(a.id(), now.minus(h, ChronoUnit.HOURS));
        }
        jdbc.update("update refound.items set deleted_at = now() where author_id = ? and created_at > now() - interval '2 hours'",
                a.id()); // xóa rồi vẫn đếm
        create(a, lost(), 0).andExpect(status().isCreated()); // tin thứ 10

        String body = create(a, lost(), 0)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andReturn().getResponse().getContentAsString();
        long retry = json.readTree(body).get("retryAfterSeconds").asLong();
        // tin cũ nhất trong cửa sổ tạo 9 giờ trước → còn khoảng 15 giờ
        assertThat(retry).isBetween(15 * 3600L - 120, 15 * 3600L);
        assertThat(count(a.id())).isEqualTo(11);
        assertThat(create(users.b(), lost(), 0).andReturn().getResponse().getStatus()).isEqualTo(201); // người khác không bị ảnh hưởng
    }

    /** FR-MATCH-04 (04 §4.5): cùng người đăng lại tin gần như cũ → 409 kèm id tin cũ, không ghi gì; force=true thì đăng. */
    @Test
    void samePosterRepostingIsSuspectedDuplicate() throws Exception {
        TestUser a = users.a();
        String first = create(a, found(), 1).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        Map<String, Object> again = found();
        again.put("location", Map.of("lat", 10.8712, "lng", 106.8035)); // lệch 0,0007° vĩ độ ≈ 78 m về phía bắc
        again.put("happenedAt", "2026-11-21T08:00:00+07:00"); // 23 giờ sau tin cũ

        create(a, again, 1)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_SUSPECTED"))
                .andExpect(jsonPath("$.existingItemId").value(json.readTree(first).get("id").asText()));
        assertThat(count(a.id())).isEqualTo(1);

        MockMultipartHttpServletRequestBuilder forced = request(a, again);
        forced.file(new MockMultipartFile("full", "f.jpg", "image/jpeg", JPEG));
        forced.file(new MockMultipartFile("thumb", "t.jpg", "image/jpeg", JPEG));
        mvc.perform(forced.param("force", "true")).andExpect(status().isCreated());
        assertThat(count(a.id())).isEqualTo(2);
    }

    /** 04 §4.5: đăng lại cùng ảnh (app nén lại nên byte khác) thì vẫn nghi trùng dù khác danh mục, cách xa, lệch ngày. */
    @Test
    void sameImageIsSuspectedDuplicateEvenIfEverythingElseDiffers() throws Exception {
        TestUser a = users.a();
        BufferedImage photo = ImageHashTest.scene(512, 384, false);
        String first = createWith(a, found(), ImageHashTest.jpeg(photo, 0.9f))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        assertThat(jdbc.queryForObject("select count(dhash) from refound.item_images where item_id = ?::uuid",
                Integer.class, json.readTree(first).get("id").asText())).isEqualTo(1);

        Map<String, Object> again = found();
        again.put("category", "other");
        again.put("description", "Ví nâu nhặt ở căng tin");
        again.put("location", Map.of("lat", 10.8800, "lng", 106.8035)); // ≈ 1 km
        again.put("happenedAt", "2026-11-25T09:00:00+07:00"); // 5 ngày sau
        createWith(a, again, ImageHashTest.jpeg(photo, 0.6f))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.existingItemId").value(json.readTree(first).get("id").asText()));

        createWith(a, again, ImageHashTest.jpeg(ImageHashTest.scene(512, 384, true), 0.9f)) // ảnh khác
                .andExpect(status().isCreated());
    }

    @Test
    void otherPosterOrCategoryIsNotDuplicate() throws Exception {
        TestUser a = users.a();
        create(a, lost(), 0).andExpect(status().isCreated());
        create(users.b(), lost(), 0).andExpect(status().isCreated());
        Map<String, Object> phone = lost();
        phone.put("category", "phone");
        create(a, phone, 0).andExpect(status().isCreated());
    }

    /** 7.3: Storage lỗi → 503, DB không có tin nào. */
    @Test
    void storageFailureIs503AndWritesNothing() throws Exception {
        TestUser a = users.a();
        storage.failUploads = true;
        try {
            create(a, found(), 1)
                    .andExpect(status().isServiceUnavailable())
                    .andExpect(jsonPath("$.code").value("STORAGE_UNAVAILABLE"));
        } finally {
            storage.failUploads = false;
        }
        assertThat(count(a.id())).isZero();
    }

    @Test
    void unauthenticatedIs401() throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/v1/items");
        req.part(new MockPart("data", json.writeValueAsBytes(lost())));
        mvc.perform(req).andExpect(status().isUnauthorized());
    }

    @Test
    void categoriesListsFourteenWithSensitiveFlag() throws Exception {
        mvc.perform(get("/api/v1/categories").header("Authorization", users.a().bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(14))
                .andExpect(jsonPath("$[?(@.code == 'student_card')].sensitive").value(true))
                .andExpect(jsonPath("$[?(@.code == 'wallet')].nameVi").value("Ví"));
    }

    // --- D15: tin giấy tờ (13-giay-to.md 13.2–13.5). Quyền xem bản che của người khác: test truy cập chéo riêng. ---

    /** Ảnh trắng thật 64×48 để server giải mã và vẽ che được. */
    static final byte[] PHOTO = whitePhoto();
    /** Che nửa trái ảnh thứ nhất. */
    static final List<List<Map<String, Object>>> LEFT_HALF =
            List.of(List.of(Map.of("kind", "rect", "x", 0, "y", 0, "width", 0.5, "height", 1)));

    static byte[] whitePhoto() {
        BufferedImage img = new BufferedImage(64, 48, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, 64, 48);
        g.dispose();
        try {
            return ImageHashTest.jpeg(img, 0.9f);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    static int gray(byte[] jpeg, int x, int y) throws IOException {
        int rgb = ImageIO.read(new ByteArrayInputStream(jpeg)).getRGB(x, y);
        return ((rgb >> 16 & 0xFF) + (rgb >> 8 & 0xFF) + (rgb & 0xFF)) / 3;
    }

    @Test
    void cardWithCoverStoresBothVersionsAndOnlyHmacOfIdentity() throws Exception {
        Map<String, Object> card = found();
        card.put("category", "student_card");
        card.put("publicImages", true);
        card.put("covers", LEFT_HALF);
        card.put("identity", Map.of("fullName", "Nguyễn Đức Kiên", "suffix", "B21DCCN123"));
        MockMultipartHttpServletRequestBuilder req = request(users.a(), card);
        req.file(new MockMultipartFile("full", "f.jpg", "image/jpeg", PHOTO));
        req.file(new MockMultipartFile("thumb", "t.jpg", "image/jpeg", PHOTO));
        String body = mvc.perform(req)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.idHint").value("N*** Đ*** K***"))
                .andExpect(jsonPath("$.publicImages").value(true))
                .andExpect(jsonPath("$.hasIdentity").value(true))
                .andExpect(jsonPath("$.identity").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertThat(body).doesNotContain("Kiên", "Nguyễn", "B21DCCN123", "N123"); // BR-16: không trả lại chữ gốc

        UUID id = UUID.fromString(json.readTree(body).get("id").asText());
        // tác giả xem ảnh gốc; bản che nằm riêng
        assertThat(json.readTree(body).at("/images/0/thumbUrl").asText()).endsWith(id + "/0_thumb.jpg");
        assertThat(storage.file("items/" + id + "/0.jpg")).isEqualTo(PHOTO);
        // server tự vẽ bản che từ ảnh gốc: nửa trái đen, nửa phải giữ nguyên
        for (String cover : List.of("/0_cover.jpg", "/0_cover_thumb.jpg")) {
            byte[] painted = storage.file("items/" + id + cover);
            assertThat(gray(painted, 8, 24)).isLessThan(40);
            assertThat(gray(painted, 56, 24)).isGreaterThan(215);
        }
        assertThat(jdbc.queryForMap("select cover_full_path, cover_thumb_path from refound.item_images where item_id = ?", id))
                .containsEntry("cover_full_path", "items/" + id + "/0_cover.jpg")
                .containsEntry("cover_thumb_path", "items/" + id + "/0_cover_thumb.jpg");

        Map<String, Object> ids = jdbc.queryForMap(
                "select name_hmac, suffix_hmac from refound.item_identifiers where item_id = ?", id);
        assertThat((byte[]) ids.get("name_hmac")).hasSize(32)
                .isNotEqualTo("NGUYEN DUC KIEN".getBytes(StandardCharsets.UTF_8));
        assertThat((byte[]) ids.get("suffix_hmac")).hasSize(32);
    }

    /** Cùng họ tên, 4 ký tự cuối gõ khác cách phải ra cùng HMAC thì G02 mới khớp được. */
    @Test
    void sameIdentityTypedDifferentlyGivesSameHmac() throws Exception {
        Map<String, Object> mine = lost();
        mine.put("category", "student_card");
        mine.put("identity", Map.of("fullName", "  nguyễn   đức KIÊN ", "suffix", "b21-dccn-123"));
        String body = create(users.b(), mine, 0).andExpect(status().isCreated())
                .andExpect(jsonPath("$.idHint").value("N*** Đ*** K***"))
                .andReturn().getResponse().getContentAsString();
        UUID lostId = UUID.fromString(json.readTree(body).get("id").asText());

        Map<String, Object> card = found();
        card.put("category", "student_card");
        card.put("identity", Map.of("fullName", "Nguyễn Đức Kiên", "suffix", "B21DCCN123"));
        body = create(users.a(), card, 1).andExpect(status().isCreated())
                .andExpect(jsonPath("$.publicImages").value(false))
                .andReturn().getResponse().getContentAsString();
        UUID foundId = UUID.fromString(json.readTree(body).get("id").asText());

        Integer same = jdbc.queryForObject("""
                select count(*) from refound.item_identifiers l join refound.item_identifiers f
                  on f.name_hmac = l.name_hmac and f.suffix_hmac = l.suffix_hmac
                where l.item_id = ? and f.item_id = ?
                """, Integer.class, lostId, foundId);
        assertThat(same).isEqualTo(1);
    }

    /** PATCH (13.5): bản che chỉ tắt được; đổi khỏi danh mục giấy tờ thì bỏ nhận diện; gửi hai ô trống là xóa. */
    @Test
    void editPublicImagesAndIdentity() throws Exception {
        TestUser a = users.a();
        Map<String, Object> card = found();
        card.put("category", "id_card");
        card.put("publicImages", true);
        card.put("covers", LEFT_HALF);
        card.put("identity", Map.of("fullName", "Trần Thị Ánh", "suffix", "0790 1234 5678"));
        MockMultipartHttpServletRequestBuilder req = request(a, card);
        req.file(new MockMultipartFile("full", "f.jpg", "image/jpeg", PHOTO));
        req.file(new MockMultipartFile("thumb", "t.jpg", "image/jpeg", PHOTO));
        String body = mvc.perform(req).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String url = "/api/v1/items/" + json.readTree(body).get("id").asText();
        UUID id = UUID.fromString(json.readTree(body).get("id").asText());

        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"publicImages\": false}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.publicImages").value(false));
        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"publicImages\": true}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("publicImages"));

        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identity\": {\"fullName\": \"Lê\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idHint").value("L***")).andExpect(jsonPath("$.hasIdentity").value(true));
        assertThat(jdbc.queryForObject("select suffix_hmac is null from refound.item_identifiers where item_id = ?",
                Boolean.class, id)).isTrue(); // gửi identity là thay toàn bộ

        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identity\": {\"fullName\": \" \", \"suffix\": null}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.idHint").doesNotExist()).andExpect(jsonPath("$.hasIdentity").value(false));

        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identity\": {\"suffix\": \"5678\"}}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.hasIdentity").value(true));
        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\": \"wallet\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.hasIdentity").value(false));
        assertThat(jdbc.queryForObject("select count(*) from refound.item_identifiers where item_id = ?",
                Integer.class, id)).isZero();
    }

    /**
     * 13.4: gửi nhận diện kín tối đa 10 lần / 24 giờ mỗi người, để không dò được số trên giấy tờ người khác qua lý do
     * khớp. Sửa phần khác và xóa nhận diện không bị đếm.
     */
    @Test
    void identitySubmissionsAreRateLimited() throws Exception {
        TestUser a = users.a();
        Map<String, Object> card = found();
        card.put("category", "id_card");
        String body = create(a, card, 1).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String url = "/api/v1/items/" + json.readTree(body).get("id").asText();
        jdbc.update("insert into refound.identity_submissions (user_id, created_at) values (?, now() - interval '25 hours')",
                a.id()); // ngoài cửa sổ
        for (int i = 0; i < 9; i++) {
            jdbc.update("insert into refound.identity_submissions (user_id, created_at) values (?, now() - interval '1 hour')",
                    a.id());
        }

        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identity\": {\"suffix\": \"5678\"}}"))
                .andExpect(status().isOk()); // lần thứ 10
        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identity\": {\"suffix\": \"5679\"}}"))
                .andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andExpect(jsonPath("$.retryAfterSeconds").isNumber());
        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\": \"Thẻ căn cước nhặt ở thư viện\"}"))
                .andExpect(status().isOk());
        mvc.perform(patch(url).header("Authorization", a.bearer()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identity\": {\"fullName\": null, \"suffix\": null}}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.hasIdentity").value(false));

        Map<String, Object> another = found();
        another.put("category", "id_card");
        another.put("identity", Map.of("suffix", "1234"));
        create(a, another, 1).andExpect(status().isTooManyRequests());

        assertThat(jdbc.queryForObject("select count(*) from refound.identity_submissions where user_id = ?",
                Integer.class, a.id())).isEqualTo(11); // 1 cũ + 9 + lần thứ 10; lần bị chặn không được ghi
    }

    @Test
    void sensitiveRulesAre400() throws Exception {
        Map<String, Object> wallet = found();
        wallet.put("publicImages", true); // ví không phải giấy tờ
        create(users.a(), wallet, 1).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("publicImages"));

        Map<String, Object> card = found();
        card.put("category", "student_card");
        card.put("publicImages", true);
        create(users.a(), card, 1).andExpect(status().isBadRequest()) // thiếu nét che
                .andExpect(jsonPath("$.errors[0].field").value("covers"));
        card.put("covers", List.of(List.of(Map.of("kind", "rect", "x", 0.8, "y", 0, "width", 0.5, "height", 1))));
        create(users.a(), card, 1).andExpect(status().isBadRequest()) // tràn ra ngoài ảnh
                .andExpect(jsonPath("$.errors[0].field").value("covers"));

        Map<String, Object> named = found();
        named.put("identity", Map.of("fullName", "Lan"));
        create(users.a(), named, 1).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("identity"));

        Map<String, Object> shortSuffix = found();
        shortSuffix.put("category", "id_card");
        shortSuffix.put("identity", Map.of("suffix", "12"));
        create(users.a(), shortSuffix, 1).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("identity.suffix"));

        assertThat(count(users.a().id())).isZero();
    }

    // --- hỗ trợ ---

    static Map<String, Object> found() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("type", "found");
        m.put("category", "wallet");
        m.put("description", "  Ví da nâu, có thẻ xe  ");
        m.put("happenedAt", "2026-11-20T09:00:00+07:00");
        m.put("location", Map.of("lat", 10.8705, "lng", 106.8035));
        m.put("question", "Trong ví có gì?");
        m.put("answer", "Thẻ xe");
        return m;
    }

    static Map<String, Object> lost() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("type", "lost");
        m.put("category", "earphones");
        m.put("description", "Tai nghe trắng, hộp sứt góc");
        m.put("happenedAt", "2026-11-20T09:00:00+07:00");
        m.put("location", Map.of("lat", 10.870345, "lng", 106.803128));
        m.put("radiusM", 200);
        return m;
    }

    private ResultActions create(TestUser user, Map<String, Object> data, int images) throws Exception {
        MockMultipartHttpServletRequestBuilder req = request(user, data);
        for (int i = 0; i < images; i++) {
            req.file(new MockMultipartFile("full", "f" + i + ".jpg", "image/jpeg", JPEG));
            req.file(new MockMultipartFile("thumb", "t" + i + ".jpg", "image/jpeg", JPEG));
        }
        return mvc.perform(req);
    }

    private ResultActions createWith(TestUser user, Map<String, Object> data, byte[] jpeg) throws Exception {
        MockMultipartHttpServletRequestBuilder req = request(user, data);
        req.file(new MockMultipartFile("full", "f.jpg", "image/jpeg", jpeg));
        req.file(new MockMultipartFile("thumb", "t.jpg", "image/jpeg", jpeg));
        return mvc.perform(req);
    }

    private MockMultipartHttpServletRequestBuilder request(TestUser user, Map<String, Object> data) throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/v1/items");
        req.file(new MockMultipartFile("data", "", MediaType.APPLICATION_JSON_VALUE, json.writeValueAsBytes(data)));
        req.header("Authorization", user.bearer());
        return req;
    }

    private void insertItemCreatedAt(UUID author, Instant createdAt) {
        jdbc.update("""
                insert into refound.items (author_id, type, category, description, happened_at, location, public_location,
                  radius_m, created_at)
                values (?, 'lost', 'wallet', 'Ví cũ đã đăng', now(), st_makepoint(106.8, 10.87)::geography,
                  st_makepoint(106.8, 10.87)::geography, 100, ?)
                """, author, OffsetDateTime.ofInstant(createdAt, ZoneOffset.UTC));
    }

    private int count(UUID author) {
        return jdbc.queryForObject("select count(*) from refound.items where author_id = ?", Integer.class, author);
    }
}
