package ru.javabot.user.controller;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.ownerwishlist.OwnerWishlistClient;
import ru.javabot.user.auth.WishlyPrincipal;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class OwnerWishlistWebControllerTest {
    @Test
    void derivesOwnerFromPrincipalAndRejectsChangedAccount() {
        var client = mock(OwnerWishlistClient.class);
        var key = "a".repeat(32);
        var controller = new OwnerWishlistWebController(client, key);
        var principal = new WishlyPrincipal(10, 500);
        controller.read(principal, "10");
        verify(client).read(10, key);
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> controller.read(principal, "11")).getStatusCode().value());
        assertEquals(401, assertThrows(ResponseStatusException.class,
                () -> controller.read(null, "10")).getStatusCode().value());
        verifyNoMoreInteractions(client);
    }
}
