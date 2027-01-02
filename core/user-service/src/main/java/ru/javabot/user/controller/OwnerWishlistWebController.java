package ru.javabot.user.controller;

import feign.FeignException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.ownerwishlist.OwnerWishlistApi;
import ru.javabot.interaction_api.model.ownerwishlist.OwnerWishlistClient;
import ru.javabot.user.auth.WishlyPrincipal;

import java.util.function.Supplier;

/** Browser facade: the actor is always derived from the authenticated session. */
@RestController
@RequestMapping("/api/me/wishlists")
public class OwnerWishlistWebController {
    private final OwnerWishlistClient client;
    private final String key;

    public OwnerWishlistWebController(OwnerWishlistClient client,
            @Value("${WISHLY_WISHLIST_API_KEY:}") String key) {
        this.client = client;
        this.key = key;
    }

    @GetMapping
    public OwnerWishlistApi.Snapshot read(@AuthenticationPrincipal WishlyPrincipal principal, @RequestParam("account") String expected) {
        long userId = actor(principal, expected);
        return downstream(() -> client.read(userId, key));
    }

    @PostMapping("/commands")
    public OwnerWishlistApi.Result execute(@AuthenticationPrincipal WishlyPrincipal principal,
                                           @RequestParam("account") String expected, @RequestBody OwnerWishlistApi.Command command) {
        long userId = actor(principal, expected);
        return downstream(() -> client.execute(userId, key, command));
    }

    private long actor(WishlyPrincipal principal, String expected) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (key == null || key.length() < 32)
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        if (!Long.toString(principal.userId()).equals(expected))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return principal.userId();
    }

    private <T> T downstream(Supplier<T> request) {
        try {
            return request.get();
        } catch (FeignException ex) {
            HttpStatus status = switch (ex.status()) {
                case 400 -> HttpStatus.BAD_REQUEST;
                case 404 -> HttpStatus.NOT_FOUND;
                case 409 -> HttpStatus.CONFLICT;
                case 413 -> HttpStatus.PAYLOAD_TOO_LARGE;
                default -> HttpStatus.SERVICE_UNAVAILABLE;
            };
            // Do not leak internal service keys, URLs or response bodies.
            throw new ResponseStatusException(status);
        }
    }
}
