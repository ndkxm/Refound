package com.refound.tag.infrastructure;

import static com.refound.common.Times.utc;

import com.refound.common.GeoPoint;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code tags}, {@code tag_scans} (P2-02). */
@Repository
public class TagRepository {

    public record Tag(UUID id, UUID ownerId, String label, String code, Instant createdAt, int scanCount,
            Instant lastScanAt) {}

    /** Không có {@code scanner_id}: chủ nhãn không được biết ai quét. */
    public record Scan(long id, String message, GeoPoint location, Instant createdAt) {}

    private static final String COLUMNS = """
            select t.id, t.owner_id, t.label, t.code, t.created_at,
              (select count(*) from refound.tag_scans s where s.tag_id = t.id) as scan_count,
              (select max(s.created_at) from refound.tag_scans s where s.tag_id = t.id) as last_scan_at
            from refound.tags t
            """;

    private final JdbcTemplate jdbc;

    public TagRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public UUID insert(UUID ownerId, String label, String code, Instant now) {
        return jdbc.queryForObject(
                "insert into refound.tags (owner_id, label, code, created_at) values (?, ?, ?, ?) returning id",
                UUID.class, ownerId, label, code, utc(now));
    }

    public int countByOwner(UUID ownerId) {
        return jdbc.queryForObject("select count(*) from refound.tags where owner_id = ?", Integer.class, ownerId);
    }

    public List<Tag> listByOwner(UUID ownerId) {
        return jdbc.query(COLUMNS + "where t.owner_id = ? order by t.created_at desc", this::map, ownerId);
    }

    public Optional<Tag> find(UUID id) {
        return jdbc.query(COLUMNS + "where t.id = ?", this::map, id).stream().findFirst();
    }

    public Optional<Tag> findByCode(String code) {
        return jdbc.query(COLUMNS + "where t.code = ?", this::map, code).stream().findFirst();
    }

    /**
     * Xóa nhãn của chính {@code ownerId}; lượt quét và tin nhắn của chúng xóa theo (cascade).
     *
     * @return đường dẫn ảnh chat cần xóa khỏi Storage; rỗng nếu không có nhãn này của {@code ownerId}
     */
    public Optional<List<String>> delete(UUID id, UUID ownerId) {
        List<String> images = jdbc.queryForList("""
                select m.image_path from refound.chat_messages m
                join refound.tag_scans s on s.id = m.scan_id join refound.tags t on t.id = s.tag_id
                where t.id = ? and t.owner_id = ? and m.image_path is not null
                """, String.class, id, ownerId);
        boolean gone = jdbc.update("delete from refound.tags where id = ? and owner_id = ?", id, ownerId) == 1;
        return gone ? Optional.of(images) : Optional.empty();
    }

    public List<Scan> scans(UUID tagId, int limit) {
        return jdbc.query("""
                select id, message, st_y(location::geometry) as lat, st_x(location::geometry) as lng, created_at
                from refound.tag_scans where tag_id = ? order by created_at desc, id desc limit ?
                """, (rs, i) -> new Scan(rs.getLong("id"), rs.getString("message"),
                rs.getObject("lat") == null ? null : new GeoPoint(rs.getDouble("lat"), rs.getDouble("lng")),
                instant(rs, "created_at")), tagId, limit);
    }

    /** Lần quét gần nhất của {@code scannerId} trên nhãn này, để giới hạn quét lại. */
    public Optional<Instant> lastScanBy(UUID tagId, UUID scannerId) {
        return Optional.ofNullable(jdbc.queryForObject(
                "select max(created_at) from refound.tag_scans where tag_id = ? and scanner_id = ?",
                OffsetDateTime.class, tagId, scannerId)).map(OffsetDateTime::toInstant);
    }

    /**
     * {@code st_makepoint(lng, lat)}: kinh độ trước. Hàm PostGIS là STRICT nên {@code location} null cho ra cột null.
     */
    public long insertScan(UUID tagId, UUID scannerId, String message, GeoPoint location, Instant now) {
        return jdbc.queryForObject("""
                insert into refound.tag_scans (tag_id, scanner_id, message, location, created_at)
                values (?, ?, ?, st_setsrid(st_makepoint(?::float8, ?::float8), 4326)::geography, ?)
                returning id
                """, Long.class, tagId, scannerId, message, location == null ? null : location.lng(),
                location == null ? null : location.lat(), utc(now));
    }

    /** Hai bên của chat một lượt quét. */
    public record Participants(UUID tagId, UUID ownerId, UUID scannerId) {}

    public Optional<Participants> participants(long scanId) {
        return jdbc.query("""
                select s.tag_id, t.owner_id, s.scanner_id from refound.tag_scans s join refound.tags t on t.id = s.tag_id
                where s.id = ?
                """, (rs, i) -> new Participants(rs.getObject("tag_id", UUID.class), rs.getObject("owner_id", UUID.class),
                rs.getObject("scanner_id", UUID.class)), scanId).stream().findFirst();
    }

    /**
     * Số tin người quét đã gửi (gộp mọi lượt quét của người đó trên nhãn này) kể từ tin trả lời cuối của chủ nhãn.
     * Chủ chưa trả lời lần nào thì đếm mọi tin.
     */
    public int unansweredScannerMessages(UUID tagId, UUID scannerId) {
        return jdbc.queryForObject("""
                with thread as (
                  select m.id, m.sender_id from refound.chat_messages m join refound.tag_scans s on s.id = m.scan_id
                  where s.tag_id = ? and s.scanner_id = ?)
                select count(*) from thread
                where sender_id = ? and id > coalesce((select max(id) from thread where sender_id <> ?), 0)
                """, Integer.class, tagId, scannerId, scannerId, scannerId);
    }

    private Tag map(ResultSet rs, int row) throws SQLException {
        return new Tag(rs.getObject("id", UUID.class), rs.getObject("owner_id", UUID.class), rs.getString("label"),
                rs.getString("code"), instant(rs, "created_at"), rs.getInt("scan_count"), instant(rs, "last_scan_at"));
    }

    private static Instant instant(ResultSet rs, String column) throws SQLException {
        OffsetDateTime t = rs.getObject(column, OffsetDateTime.class);
        return t == null ? null : t.toInstant();
    }
}
