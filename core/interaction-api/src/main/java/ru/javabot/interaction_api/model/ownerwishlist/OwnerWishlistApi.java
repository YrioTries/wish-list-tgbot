package ru.javabot.interaction_api.model.ownerwishlist;

import java.util.List;

/** Owner-only contract. IDs are decimal strings on the wire, never JS numbers. */
public final class OwnerWishlistApi {
    private OwnerWishlistApi() {}

    public record ListDraft(String title, String visibility, String mode) {}
    public record WishDraft(String title, String category, Long price, String photo, String url,
                            String customImageUrl, String note, String priority, String catalogId) {}
    public record ListView(String id, String title, String visibility, String mode) {}
    public record WishView(String id, String wishlistId, String title, String category, Long price,
                           String photo, String url, String customImageUrl, String note,
                           String priority, String catalogId, String createdAt, String status,
                           boolean favorite, String image) {}
    public record Snapshot(List<ListView> lists, List<WishView> wishes) {}
    /** Command ID supports replay of creation requests while the created object exists. */
    public record Command(String operation, String id, String listId, ListDraft list,
                          WishDraft wish, String catalogId, Boolean flag, String requestId) {}
    public record Result(Snapshot snapshot, String id) {}
}
