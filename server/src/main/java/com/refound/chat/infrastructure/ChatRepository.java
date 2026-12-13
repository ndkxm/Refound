package com.refound.chat.infrastructure;

import static com.refound.common.Times.utc;

import com.refound.common.GeoPoint;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Bảng {@code chat_messages} (02 §2.2): tin của claim ({@code claim_id}) hoặc của lượt quét nhãn ({@code scan_id}). */
@Repository
public class ChatRepository {

    /** Nội dung một tin: đúng một trong ba ô khác null (ràng buộc {@code chat_messages_content_ck}). */
    public record Content(String body, String imagePath, GeoPoint location) {}

    public record Message(long id, UUID senderId, Content content, Instant createdAt) {}

    private final JdbcTemplate jdbc;

    public ChatRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** Tin nhắn có id lớn hơn {@code afterId} (null là từ đầu), cũ trước. */
    public List<Message> list(UUID claimId, Long afterId, int limit) {
        return list("claim_id", claimId, afterId, limit);
    }

    /** Như {@link #list(UUID, Long, int)}, cho chat của một lượt quét nhãn. */
    public List<Message> listScan(long scanId, Long afterId, int limit) {
        return list("scan_id", scanId, afterId, limit);
    }

    private List<Message> list(String thread, Object threadId, Long afterId, int limit) {
        return jdbc.query("select id, sender_id, body, image_path, st_y(location::geometry) as lat,"
                + " st_x(location::geometry) as lng, created_at from refound.chat_messages where " + thread
                + " = ? and id > ? order by id limit ?",
                (rs, i) -> {
                    double lat = rs.getDouble("lat");
                    GeoPoint at = rs.wasNull() ? null : new GeoPoint(lat, rs.getDouble("lng"));
                    return new Message(rs.getLong("id"), rs.getObject("sender_id", UUID.class),
                            new Content(rs.getString("body"), rs.getString("image_path"), at),
                            rs.getObject("created_at", OffsetDateTime.class).toInstant());
                },
                threadId, afterId == null ? 0 : afterId, limit);
    }

    /**
     * Ghi tin chỉ khi claim vẫn {@code accepted} lúc ghi (giữa lúc kiểm và lúc ghi claim có thể vừa xong hoặc bị hủy).
     *
     * @return tin vừa ghi, rỗng nếu claim không còn {@code accepted}
     */
    public Optional<Message> insert(UUID claimId, UUID senderId, Content content, Instant now) {
        return insert("claim_id", claimId, "select 1 from refound.claims where id = ? and status = 'accepted'",
                senderId, content, now);
    }

    /**
     * Ghi tin vào chat của lượt quét nếu lượt quét còn (chủ có thể vừa xóa nhãn).
     *
     * @return tin vừa ghi, rỗng nếu lượt quét không còn
     */
    public Optional<Message> insertScan(long scanId, UUID senderId, Content content, Instant now) {
        return insert("scan_id", scanId, "select 1 from refound.tag_scans where id = ?", senderId, content, now);
    }

    /** Một cuộc chat trong danh sách của một người; các ô như {@code ChatListService.ChatSummaryDto}. */
    public record Thread(String kind, String id, String title, String lastType, String lastBody, boolean lastMine,
            Instant lastAt, boolean unread) {}

    /**
     * Cuộc chat của {@code me}, tin mới nhất trước. Claim: đang {@code accepted}, hoặc đã kết thúc mà có tin nhắn.
     * Lượt quét: tên nhãn chỉ trả cho chủ nhãn.
     */
    public List<Thread> threads(UUID me, int limit) {
        return jdbc.query("""
                with threads as (
                  select 'claim' as kind, c.id::text as id, u.display_name as title, m.sender_id, m.body, m.image_path,
                         m.created_at as sent_at, coalesce(m.created_at, c.updated_at) as last_at,
                         'chat_message' as noti
                  from refound.claims c
                  join refound.users u on u.id = case when c.claimant_id = ? then c.finder_id else c.claimant_id end
                  left join lateral (select sender_id, body, image_path, created_at from refound.chat_messages
                                     where claim_id = c.id order by id desc limit 1) m on true
                  where (c.claimant_id = ? or c.finder_id = ?)
                    and (c.status = 'accepted'
                         or (c.status in ('completed', 'cancelled', 'disputed') and m.created_at is not null))
                  union all
                  select 'scan', s.id::text, case when t.owner_id = ? then t.label end, m.sender_id, m.body,
                         m.image_path, m.created_at, m.created_at, 'tag_message'
                  from refound.tag_scans s
                  join refound.tags t on t.id = s.tag_id
                  join lateral (select sender_id, body, image_path, created_at from refound.chat_messages
                                where scan_id = s.id order by id desc limit 1) m on true
                  where t.owner_id = ? or s.scanner_id = ?
                )
                select kind, id, title, left(body, 200) as last_body, last_at,
                       case when sent_at is null then null when body is not null then 'text'
                            when image_path is not null then 'image' else 'location' end as last_type,
                       coalesce(sender_id = ?, false) as last_mine,
                       exists (select 1 from refound.notifications n
                               where n.user_id = ? and n.read_at is null and n.type = threads.noti
                                 and n.payload->>'id' = threads.id) as unread
                from threads order by last_at desc, id limit ?
                """,
                (rs, i) -> new Thread(rs.getString("kind"), rs.getString("id"), rs.getString("title"),
                        rs.getString("last_type"), rs.getString("last_body"), rs.getBoolean("last_mine"),
                        rs.getObject("last_at", OffsetDateTime.class).toInstant(), rs.getBoolean("unread")),
                me, me, me, me, me, me, me, me, limit);
    }

    private Optional<Message> insert(String thread, Object threadId, String guard, UUID senderId, Content content,
            Instant now) {
        GeoPoint at = content.location();
        // st_makepoint là hàm strict: tọa độ null thì location null
        return jdbc.query("insert into refound.chat_messages (" + thread
                + ", sender_id, body, image_path, location, created_at)"
                + " select ?, ?, ?, ?, st_setsrid(st_makepoint(?::float8, ?::float8), 4326)::geography, ?"
                + " where exists (" + guard + ") returning id",
                (rs, i) -> new Message(rs.getLong("id"), senderId, content, now),
                threadId, senderId, content.body(), content.imagePath(), at == null ? null : at.lng(),
                at == null ? null : at.lat(), utc(now), threadId).stream().findFirst();
    }
}
