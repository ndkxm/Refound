package com.refound.item.application;

import static com.refound.common.Times.vn;

import com.refound.common.storage.StorageClient;
import com.refound.item.application.ItemDtos.ImageDto;
import com.refound.item.application.ItemDtos.ItemOwnerDto;
import com.refound.item.application.ItemDtos.ItemPublicDto;
import com.refound.item.application.ItemDtos.ItemSummaryDto;
import com.refound.item.domain.Item;
import com.refound.item.domain.ItemAccess;
import com.refound.item.domain.ItemAccess.ImageVariant;
import com.refound.item.domain.ItemAccess.View;
import com.refound.item.domain.ItemImage;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;

/** Dựng DTO theo mức xem và ký URL ảnh theo lô một lần gọi Storage cho mỗi response (ADR-06, U12). */
@Component
public class ItemViews {

    static final Duration URL_TTL = Duration.ofHours(1);
    private static final Logger log = LoggerFactory.getLogger(ItemViews.class);

    private final StorageClient storage;

    public ItemViews(StorageClient storage) {
        this.storage = storage;
    }

    public ItemOwnerDto owner(Item item, List<ItemImage> images) {
        return toOwner(item, imageDtos(images, ImageVariant.ORIGINAL, sign(allPaths(images, ImageVariant.ORIGINAL))));
    }

    /** Chi tiết tin theo mức xem ({@link ItemAccess#requireView}). */
    public Object detail(Item item, View view, List<ItemImage> images) {
        return view == View.FULL ? owner(item, images) : publicView(item, images);
    }

    /** Nhiều tin của chủ (trang {@code /me/items}): một lần ký cho cả trang. */
    public List<ItemOwnerDto> owners(List<Item> items, Map<UUID, List<ItemImage>> imagesByItem) {
        List<ItemImage> all = items.stream().flatMap(i -> imagesOf(imagesByItem, i).stream()).toList();
        Map<String, String> urls = sign(allPaths(all, ImageVariant.ORIGINAL));
        return items.stream()
                .map(i -> toOwner(i, imageDtos(imagesOf(imagesByItem, i), ImageVariant.ORIGINAL, urls)))
                .toList();
    }

    public ItemPublicDto publicView(Item item, List<ItemImage> images) {
        ImageVariant variant = publicVariant(item);
        return new ItemPublicDto(item.id(), item.authorId(), item.type().db(), item.status().db(), item.category(),
                item.sensitive(), item.description(), vn(item.happenedAt()), item.publicLocation(), item.radiusM(),
                imageDtos(images, variant, sign(allPaths(images, variant))), vn(item.createdAt()), item.idHint(),
                item.publicImages());
    }

    /** Dòng danh sách công khai: ảnh nhỏ vị trí 0 theo {@link #publicVariant} (BR-08). Một lần ký cho cả trang. */
    public List<ItemSummaryDto> summaries(List<Item> items, Map<UUID, List<ItemImage>> imagesByItem) {
        Map<UUID, String> thumbPath = new HashMap<>();
        for (Item i : items) {
            List<ItemImage> imgs = imagesOf(imagesByItem, i);
            String path = imgs.isEmpty() ? null : thumb(imgs.getFirst(), publicVariant(i));
            if (path != null) {
                thumbPath.put(i.id(), path);
            }
        }
        Map<String, String> urls = sign(thumbPath.values());
        return items.stream()
                .map(i -> new ItemSummaryDto(i.id(), i.type().db(), i.status().db(), i.category(), i.sensitive(),
                        i.description(), vn(i.happenedAt()), i.publicLocation(), i.radiusM(),
                        thumbPath.containsKey(i.id()) ? urls.get(thumbPath.get(i.id())) : null, vn(i.createdAt()),
                        i.idHint(), i.publicImages()))
                .toList();
    }

    /** Người không phải tác giả, admin xem tin công khai: ảnh gốc, bản che hay không có (13.2). */
    private static ImageVariant publicVariant(Item item) {
        return ItemAccess.images(View.PUBLIC, item.sensitive(), item.publicImages());
    }

    private static String full(ItemImage img, ImageVariant v) {
        return switch (v) {
            case ORIGINAL -> img.fullPath();
            case COVER -> img.coverFullPath();
            case NONE -> null;
        };
    }

    private static String thumb(ItemImage img, ImageVariant v) {
        return switch (v) {
            case ORIGINAL -> img.thumbPath();
            case COVER -> img.coverThumbPath();
            case NONE -> null;
        };
    }

    private static List<ItemImage> imagesOf(Map<UUID, List<ItemImage>> imagesByItem, Item item) {
        return imagesByItem.getOrDefault(item.id(), List.of());
    }

    private static ItemOwnerDto toOwner(Item item, List<ImageDto> images) {
        return new ItemOwnerDto(item.id(), item.authorId(), item.type().db(), item.status().db(), item.category(),
                item.sensitive(), item.description(), vn(item.happenedAt()), item.location(), item.publicLocation(),
                item.radiusM(), images, item.embeddingStatus(), item.closedReason(), vn(item.createdAt()),
                vn(item.updatedAt()), vn(item.lastActivityAt()), item.idHint(), item.publicImages(), item.hasIdentity());
    }

    /** Ảnh không có bản theo {@code v} (bản che thiếu, hoặc {@code NONE}) thì bỏ hẳn, không trả URL ảnh gốc thay. */
    private static List<ImageDto> imageDtos(List<ItemImage> images, ImageVariant v, Map<String, String> urls) {
        return images.stream()
                .filter(img -> full(img, v) != null && thumb(img, v) != null)
                .map(img -> new ImageDto(img.id(), img.position(), urls.get(full(img, v)), urls.get(thumb(img, v))))
                .toList();
    }

    private static List<String> allPaths(List<ItemImage> images, ImageVariant v) {
        List<String> paths = new ArrayList<>();
        for (ItemImage img : images) {
            if (full(img, v) != null && thumb(img, v) != null) {
                paths.add(full(img, v));
                paths.add(thumb(img, v));
            }
        }
        return paths;
    }

    /** Storage lỗi khi ký thì trả tin không có URL ảnh, không làm hỏng cả request (như ảnh đại diện ở P0-02). */
    private Map<String, String> sign(Collection<String> paths) {
        if (paths.isEmpty()) {
            return Map.of();
        }
        try {
            return storage.signedUrls(paths, URL_TTL);
        } catch (RestClientException e) {
            log.warn("Không ký được {} URL ảnh", paths.size(), e);
            return Map.of();
        }
    }
}
