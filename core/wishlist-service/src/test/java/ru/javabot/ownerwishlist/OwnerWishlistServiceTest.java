package ru.javabot.ownerwishlist;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.ownerwishlist.OwnerWishlistApi.Command;
import ru.javabot.interaction_api.model.wish.dto.WishStatus;
import ru.javabot.interaction_api.model.wishlist.dto.AccessRights;
import ru.javabot.wish.dao.WishDao;
import ru.javabot.wish.repository.WishRepository;
import ru.javabot.wishlist.dao.WishlistDao;
import ru.javabot.wishlist.repository.WishlistRepository;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class OwnerWishlistServiceTest {
    private WishlistRepository lists;
    private WishRepository wishes;
    private OwnerWishlistService service;

    @BeforeEach
    void init() {
        lists = mock(WishlistRepository.class);
        wishes = mock(WishRepository.class);
        service = new OwnerWishlistService(lists, wishes, mock(JdbcTemplate.class));
        when(lists.findByOwnerId(10L)).thenReturn(List.of(
                WishlistDao.builder().id(1L).ownerId(10L).name("Owned").accessRights(AccessRights.PRIVATE).build()));
        when(wishes.findByWishlistIdIn(List.of(1L))).thenReturn(List.of(
                WishDao.builder().id(2L).wishlistId(1L).name("Owned wish").status(WishStatus.AVAILABLE).build()));
    }

    @Test
    void readsOnlyOwnedListsAndWishes() {
        var result = service.read(10);
        assertEquals(List.of("1"), result.lists().stream().map(l -> l.id()).toList());
        assertEquals(List.of("2"), result.wishes().stream().map(w -> w.id()).toList());
        verify(wishes).findByWishlistIdIn(List.of(1L));
    }

    @Test
    void rejectsDeletingAnotherUsersWishWithoutLoadingIt() {
        var command = new Command("removeWish", "99", null, null, null, null, null, null);
        var failure = assertThrows(ResponseStatusException.class, () -> service.execute(10, command));
        assertEquals(404, failure.getStatusCode().value());
        verify(wishes, never()).delete(any());
        verify(wishes, never()).findById(any());
    }

    @Test
    void rejectsMovingWishIntoAnotherUsersList() {
        var command = new Command("moveWish", "2", "99", null, null, null, null, null);
        var failure = assertThrows(ResponseStatusException.class, () -> service.execute(10, command));
        assertEquals(404, failure.getStatusCode().value());
        verify(wishes, never()).save(any());
    }

    @Test
    void internalEndpointFailsClosedWhenKeyMissing() {
        var controller = new OwnerWishlistController(service, "a".repeat(32));
        assertEquals(403, assertThrows(ResponseStatusException.class, () -> controller.read(10, null)).getStatusCode().value());
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> controller.read(10, "b".repeat(32))).getStatusCode().value());
    }
}
