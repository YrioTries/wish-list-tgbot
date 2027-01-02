package ru.javabot.ownerwishlist;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.ownerwishlist.OwnerWishlistApi;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/internal/owner-wishlists")
public class OwnerWishlistController {
    private final OwnerWishlistService service;
    private final String key;

    public OwnerWishlistController(OwnerWishlistService service,
            @Value("${WISHLY_WISHLIST_API_KEY:}") String key) {
        this.service = service;
        this.key = key;
    }

    @GetMapping("/{ownerId}")
    public OwnerWishlistApi.Snapshot read(@PathVariable long ownerId,
            @RequestHeader(value = "X-Wishly-Owner-Key", required = false) String supplied) {
        authorize(ownerId, supplied);
        return service.read(ownerId);
    }

    @PostMapping("/{ownerId}/commands")
    public OwnerWishlistApi.Result execute(@PathVariable long ownerId,
            @RequestHeader(value = "X-Wishly-Owner-Key", required = false) String supplied,
            @RequestBody OwnerWishlistApi.Command command) {
        authorize(ownerId, supplied);
        return service.execute(ownerId, command);
    }

    private void authorize(long ownerId, String supplied) {
        if (key == null || key.length() < 32 || supplied == null || ownerId <= 0 ||
            !MessageDigest.isEqual(key.getBytes(StandardCharsets.UTF_8), supplied.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
    }
}
