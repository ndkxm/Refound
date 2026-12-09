package com.refound.matching.infrastructure;

import static com.refound.common.Times.utc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Đối chiếu nền (04 §4.4): cặp tin đối ứng và bảng {@code match_candidates}. */
@Repository
public class MatchRepository {

    private final JdbcTemplate jdbc;

    public MatchRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Một cặp (tin mất, tin nhặt) với giá trị thô để chấm. {@code deltaHours} = nhặt − mất; {@code radiusM} của tin
     * mất; {@code cosine} là max trên mọi cặp vector của hai tin (null nếu không cùng model).
     */
    public record Pair(
            UUID lostId, UUID foundId, UUID lostAuthorId, UUID foundAuthorId, Double cosine, double distanceM, Integer radiusM,
            double deltaHours, String lostCategory, String lostGroup, String foundCategory, String foundGroup) {}

    private static final String PAIR_SELECT = """
            select l.id as lost_id, f.id as found_id, l.author_id as lost_author, f.author_id as found_author,
              (select max(1 - (a.embedding <=> b.embedding)) from refound.item_embeddings a
                 join refound.item_embeddings b on b.model = a.model
               where a.item_id = l.id and b.item_id = f.id and a.model = ?) as cos,
              st_distance(l.public_location, f.public_location) as dist_m, l.radius_m,
              extract(epoch from f.happened_at - l.happened_at) / 3600 as dh,
              l.category as l_cat, lc.group_code as l_group, f.category as f_cat, fc.group_code as f_group
            from refound.items l join refound.items f on l.type = 'lost' and f.type = 'found'
              join refound.categories lc on lc.code = l.category
              join refound.categories fc on fc.code = f.category
            """;

    /**
     * Mọi tin đối ứng của {@code itemId} đã có vector, qua lọc cứng 4.2 (cách ≤ 3 km, nhặt không trước lúc mất quá
     * 24 h), cả hai đang {@code open}, khác tác giả, hai tác giả không chặn nhau (03 §3.5).
     */
    public List<Pair> pairsOf(UUID itemId, String model) {
        return jdbc.query(PAIR_SELECT + """
                where (l.id = ? or f.id = ?)
                  and l.status = 'open' and f.status = 'open' and l.deleted_at is null and f.deleted_at is null
                  and l.embedding_status = 'done' and f.embedding_status = 'done'
                  and l.author_id <> f.author_id
                  and st_dwithin(l.public_location, f.public_location, ?)
                  and f.happened_at >= l.happened_at - interval '24 hours'
                  and not exists (select 1 from refound.user_blocks b
                                  where (b.blocker_id = l.author_id and b.blocked_id = f.author_id)
                                     or (b.blocker_id = f.author_id and b.blocked_id = l.author_id))
                """, MatchRepository::mapPair, model, itemId, itemId, SearchRepository.MAX_DISTANCE_M);
    }

    /** Một cặp cụ thể, không lọc cứng (báo khớp chủ động, FR-MATCH-06); service đã kiểm trạng thái hai tin. */
    public Optional<Pair> pair(UUID lostId, UUID foundId, String model) {
        return jdbc.query(PAIR_SELECT + " where l.id = ? and f.id = ?", MatchRepository::mapPair, model, lostId,
                foundId).stream().findFirst();
    }

    /**
     * FR-MATCH-06: ghi cặp {@code finder_report} bất kể ngưỡng; cặp đã có (kể cả đã bị ẩn) thì chuyển sang
     * {@code finder_report}, {@code active}.
     *
     * @return id ứng viên và nguồn trước đó (null nếu cặp mới), để chỉ báo chủ tin mất lần đầu Finder báo
     */
    public Reported upsertReport(UUID lostId, UUID foundId, double score, String components, Instant now) {
        String before = jdbc.query("""
                select source from refound.match_candidates where lost_item_id = ? and found_item_id = ? for update
                """, (rs, i) -> rs.getString(1), lostId, foundId).stream().findFirst().orElse(null);
        UUID id = jdbc.queryForObject("""
                insert into refound.match_candidates (lost_item_id, found_item_id, score, components, source,
                  notified_at)
                values (?, ?, ?, cast(? as jsonb), 'finder_report', ?)
                on conflict (lost_item_id, found_item_id) do update
                  set score = excluded.score, components = excluded.components, source = 'finder_report',
                      status = 'active', notified_at = coalesce(refound.match_candidates.notified_at, excluded.notified_at)
                returning id
                """, UUID.class, lostId, foundId, score, components, utc(now));
        return new Reported(id, before);
    }

    public record Reported(UUID matchId, String previousSource) {}

    /** Hai người có chặn nhau không, chiều nào cũng tính (03 §3.5). */
    public boolean blockedEitherWay(UUID a, UUID b) {
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                select exists (select 1 from refound.user_blocks
                               where (blocker_id = ? and blocked_id = ?) or (blocker_id = ? and blocked_id = ?))
                """, Boolean.class, a, b, b, a));
    }

    /**
     * Ghi/cập nhật điểm; dòng đã {@code dismissed} giữ nguyên trạng thái, nguồn {@code finder_report} giữ nguyên. Cặp
     * {@code identity} (13.4) giữ nguồn, lý do và điểm cao hơn.
     *
     * @param components JSON {@code {v, d, t, c, distanceM, radiusM, deltaHours}}
     */
    public void upsert(UUID lostId, UUID foundId, double score, String components) {
        jdbc.update("""
                insert into refound.match_candidates (lost_item_id, found_item_id, score, components)
                values (?, ?, ?, cast(? as jsonb))
                on conflict (lost_item_id, found_item_id) do update
                  set score = case when refound.match_candidates.source = 'identity'
                                then greatest(refound.match_candidates.score, excluded.score) else excluded.score end,
                      components = case when refound.match_candidates.source = 'identity'
                                then refound.match_candidates.components else excluded.components end
                """, lostId, foundId, score, components);
    }

    /** Cặp trùng 4 ký tự cuối trên giấy tờ (13.4); {@code sameName} khi cả hai có họ tên và trùng. */
    public record IdentityPair(UUID lostId, UUID foundId, boolean sameName) {}

    /**
     * 13.4: tin đối ứng của {@code itemId} trùng HMAC 4 ký tự cuối, cả hai danh mục nhạy cảm, đang {@code open}, khác
     * tác giả, không chặn nhau. Không lọc khoảng cách và thời gian như {@link #pairsOf}, không cần vector.
     */
    public List<IdentityPair> identityPairsOf(UUID itemId) {
        return jdbc.query("""
                select l.id as lost_id, f.id as found_id, coalesce(li.name_hmac = fi.name_hmac, false) as same_name
                from refound.items l join refound.items f on l.type = 'lost' and f.type = 'found'
                  join refound.categories lc on lc.code = l.category and lc.sensitive
                  join refound.categories fc on fc.code = f.category and fc.sensitive
                  join refound.item_identifiers li on li.item_id = l.id
                  join refound.item_identifiers fi on fi.item_id = f.id and fi.suffix_hmac = li.suffix_hmac
                where (l.id = ? or f.id = ?)
                  and l.status = 'open' and f.status = 'open' and l.deleted_at is null and f.deleted_at is null
                  and l.author_id <> f.author_id
                  and not exists (select 1 from refound.user_blocks b
                                  where (b.blocker_id = l.author_id and b.blocked_id = f.author_id)
                                     or (b.blocker_id = f.author_id and b.blocked_id = l.author_id))
                """, (rs, i) -> new IdentityPair(rs.getObject("lost_id", UUID.class), rs.getObject("found_id", UUID.class),
                rs.getBoolean("same_name")), itemId, itemId);
    }

    /**
     * Ghi cặp {@code identity} bất kể ngưỡng. Cặp {@code finder_report} giữ nguồn; cặp từ nguồn khác giữ điểm cao hơn;
     * cặp {@code identity} cũ lấy điểm mới (nhận diện vừa đổi). Dòng {@code dismissed} giữ nguyên trạng thái.
     */
    public void upsertIdentity(UUID lostId, UUID foundId, double score, String components) {
        jdbc.update("""
                insert into refound.match_candidates (lost_item_id, found_item_id, score, components, source)
                values (?, ?, ?, cast(? as jsonb), 'identity')
                on conflict (lost_item_id, found_item_id) do update
                  set score = case when refound.match_candidates.source = 'identity' then excluded.score
                                else greatest(refound.match_candidates.score, excluded.score) end,
                      components = excluded.components,
                      source = case when refound.match_candidates.source = 'finder_report' then 'finder_report'
                                else 'identity' end
                """, lostId, foundId, score, components);
    }

    /** Ứng viên {@code identity} của tin không còn trùng (vừa sửa nhận diện); tin bên kia còn mở mới xóa, như {@link #deleteStaleAuto}. */
    public void deleteStaleIdentity(UUID itemId, List<UUID> keepPairsWith) {
        jdbc.update("""
                delete from refound.match_candidates m using refound.items o
                where (m.lost_item_id = ? or m.found_item_id = ?) and m.source = 'identity'
                  and o.id = case when m.lost_item_id = ? then m.found_item_id else m.lost_item_id end
                  and o.status = 'open' and o.deleted_at is null
                  and not (o.id = any(?))
                """, ps -> {
            ps.setObject(1, itemId);
            ps.setObject(2, itemId);
            ps.setObject(3, itemId);
            ps.setArray(4, ps.getConnection().createArrayOf("uuid", keepPairsWith.toArray()));
        });
    }

    /**
     * Ứng viên {@code auto} còn {@code active} của tin mà lượt chấm mới không còn qua ngưỡng. Chỉ xóa khi tin bên kia đã
     * được chấm lượt này (đang {@code open}, có vector); tin bên kia tạm {@code claimed}, chờ duyệt hay đang embed lại
     * thì giữ dòng (danh sách đã ẩn nó) để không mất {@code notified_at} và báo lại lần hai khi nó mở lại.
     */
    public void deleteStaleAuto(UUID itemId, List<UUID> keepPairsWith) {
        jdbc.update("""
                delete from refound.match_candidates m using refound.items o
                where (m.lost_item_id = ? or m.found_item_id = ?) and m.source = 'auto' and m.status = 'active'
                  and o.id = case when m.lost_item_id = ? then m.found_item_id else m.lost_item_id end
                  and o.status = 'open' and o.deleted_at is null and o.embedding_status = 'done'
                  and not (o.id = any(?))
                """, ps -> {
            ps.setObject(1, itemId);
            ps.setObject(2, itemId);
            ps.setObject(3, itemId);
            ps.setArray(4, ps.getConnection().createArrayOf("uuid", keepPairsWith.toArray()));
        });
    }

    /**
     * Đặt {@code notified_at} nếu chưa báo và ứng viên còn {@code active}.
     *
     * @return true nếu lượt này là lượt báo (gọi đúng một lần cho mỗi cặp)
     */
    public boolean markNotified(UUID lostId, UUID foundId, Instant now) {
        return jdbc.update("""
                update refound.match_candidates set notified_at = ?
                where lost_item_id = ? and found_item_id = ? and notified_at is null and status = 'active'
                """, utc(now), lostId, foundId) == 1;
    }

    /** Một dòng của {@code GET /items/{id}/matches}. */
    public record Row(UUID matchId, UUID otherItemId, double score, String components, String source) {}

    /**
     * Ứng viên {@code active} của tin, tin bên kia còn {@code open}, chưa xóa, tác giả hai bên không chặn nhau (X25).
     * Điểm cao trước.
     */
    public List<Row> listFor(UUID itemId) {
        return jdbc.query("""
                select m.id, o.id as other_id, m.score, m.components::text as components, m.source
                from refound.match_candidates m
                  join refound.items me on me.id = ?
                  join refound.items o
                    on o.id = case when m.lost_item_id = me.id then m.found_item_id else m.lost_item_id end
                where (m.lost_item_id = me.id or m.found_item_id = me.id) and m.status = 'active'
                  and o.status = 'open' and o.deleted_at is null
                  and not exists (select 1 from refound.user_blocks b
                                  where (b.blocker_id = me.author_id and b.blocked_id = o.author_id)
                                     or (b.blocker_id = o.author_id and b.blocked_id = me.author_id))
                order by m.score desc, m.created_at desc
                """, (rs, i) -> new Row(rs.getObject("id", UUID.class), rs.getObject("other_id", UUID.class),
                rs.getDouble("score"), rs.getString("components"), rs.getString("source")), itemId);
    }

    /** Tác giả hai tin của ứng viên, để kiểm quyền {@code dismiss}. */
    public record Authors(UUID lostAuthorId, UUID foundAuthorId) {}

    public Optional<Authors> authors(UUID matchId) {
        return jdbc.query("""
                select l.author_id as la, f.author_id as fa from refound.match_candidates m
                  join refound.items l on l.id = m.lost_item_id join refound.items f on f.id = m.found_item_id
                where m.id = ?
                """, (rs, i) -> new Authors(rs.getObject("la", UUID.class), rs.getObject("fa", UUID.class)), matchId)
                .stream().findFirst();
    }

    public void dismiss(UUID matchId) {
        jdbc.update("update refound.match_candidates set status = 'dismissed' where id = ?", matchId);
    }

    private static Pair mapPair(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Pair(
                rs.getObject("lost_id", UUID.class),
                rs.getObject("found_id", UUID.class),
                rs.getObject("lost_author", UUID.class),
                rs.getObject("found_author", UUID.class),
                (Double) rs.getObject("cos"),
                rs.getDouble("dist_m"),
                (Integer) rs.getObject("radius_m"),
                rs.getDouble("dh"),
                rs.getString("l_cat"),
                rs.getString("l_group"),
                rs.getString("f_cat"),
                rs.getString("f_group"));
    }
}
