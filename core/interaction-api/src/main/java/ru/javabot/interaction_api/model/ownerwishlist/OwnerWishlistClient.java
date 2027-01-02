package ru.javabot.interaction_api.model.ownerwishlist;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(name = "wishlist-service", contextId = "ownerWishlistClient", path = "/internal/owner-wishlists")
public interface OwnerWishlistClient {
    @GetMapping("/{ownerId}")
    OwnerWishlistApi.Snapshot read(@PathVariable("ownerId") long ownerId,
                                   @RequestHeader("X-Wishly-Owner-Key") String key);

    @PostMapping("/{ownerId}/commands")
    OwnerWishlistApi.Result execute(@PathVariable("ownerId") long ownerId,
                                    @RequestHeader("X-Wishly-Owner-Key") String key,
                                    @RequestBody OwnerWishlistApi.Command command);
}
