package ru.javabot.ownerwishlist;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.ownerwishlist.OwnerWishlistApi.*;
import ru.javabot.interaction_api.model.wish.dto.WishStatus;
import ru.javabot.interaction_api.model.wishlist.dto.AccessRights;
import ru.javabot.wish.dao.WishDao;
import ru.javabot.wish.repository.WishRepository;
import ru.javabot.wishlist.dao.WishlistDao;
import ru.javabot.wishlist.repository.WishlistRepository;

import java.net.URI;
import java.time.Instant;
import java.util.*;

/** All commands operate exclusively on lists owned by the verified actor. */
@Service
public class OwnerWishlistService {
    private final WishlistRepository lists;
    private final WishRepository wishes;
    private final JdbcTemplate jdbc;

    public OwnerWishlistService(WishlistRepository lists, WishRepository wishes, JdbcTemplate jdbc) {
        this.lists = lists;
        this.wishes = wishes;
        this.jdbc = jdbc;
    }

    @Transactional
    public Snapshot read(long ownerId) {
        lock(ownerId);
        return snapshot(ownerId);
    }

    @Transactional
    public Result execute(long ownerId, Command command) {
        if (command == null || command.operation() == null) throw bad();
        lock(ownerId);
        List<WishlistDao> owned = ownedLists(ownerId);
        List<WishDao> entries = ownedWishes(owned);
        String resultId = null;
        switch (command.operation()) {
            case "ensureDefault" -> {
                if (owned.isEmpty()) {
                    WishlistDao fresh = WishlistDao.builder().ownerId(ownerId).name("Мои желания")
                            .accessRights(AccessRights.PRIVATE).mode("personal").build();
                    resultId = lists.saveAndFlush(fresh).getId().toString();
                }
            }
            case "addList" -> {
                String requestId = requestId(command);
                Optional<WishlistDao> existing = owned.stream().filter(l -> requestId.equals(l.getCreateRequestId())).findFirst();
                if (existing.isPresent()) resultId = existing.get().getId().toString();
                else {
                    WishlistDao fresh = new WishlistDao();
                    fresh.setOwnerId(ownerId);
                    fresh.setCreateRequestId(requestId);
                    writeList(fresh, command.list(), owned);
                    resultId = lists.saveAndFlush(fresh).getId().toString();
                }
            }
            case "updateList" -> {
                WishlistDao target = list(owned, command.id());
                writeList(target, command.list(), owned);
                lists.save(target);
            }
            case "removeList" -> {
                WishlistDao target = list(owned, command.id());
                WishlistDao destination = list(owned, command.listId());
                if (Objects.equals(target.getId(), destination.getId())) throw conflict();
                List<WishDao> moving = entries.stream().filter(w -> w.getWishlistId().equals(target.getId())).toList();
                Set<String> hints = new HashSet<>();
                entries.stream().filter(w -> w.getWishlistId().equals(destination.getId()))
                        .map(WishDao::getCatalogHint).filter(Objects::nonNull).forEach(hints::add);
                for (WishDao w : moving) {
                    if (w.getCatalogHint() != null && !hints.add(w.getCatalogHint())) throw conflict();
                    w.setWishlistId(destination.getId());
                }
                wishes.saveAllAndFlush(moving);
                lists.delete(target);
                lists.flush();
            }
            case "addWish" -> {
                String requestId = requestId(command);
                Optional<WishDao> existing = entries.stream().filter(w -> requestId.equals(w.getCreateRequestId())).findFirst();
                if (existing.isPresent()) resultId = existing.get().getId().toString();
                else {
                    WishlistDao destination = list(owned, command.listId());
                    WishDao wish = new WishDao();
                    wish.setCreateRequestId(requestId);
                    wish.setWishlistId(destination.getId());
                    wish.setStatus(WishStatus.AVAILABLE);
                    wish.setCreatedAt(Instant.now());
                    wish.setFavorite(false);
                    writeWish(wish, command.wish(), entries);
                    resultId = wishes.saveAndFlush(wish).getId().toString();
                }
            }
            case "updateWish" -> {
                WishDao wish = wish(entries, command.id());
                wish.setWishlistId(list(owned, command.listId()).getId());
                writeWish(wish, command.wish(), entries);
                wishes.save(wish);
            }
            case "removeWish" -> wishes.delete(wish(entries, command.id()));
            case "setStatus" -> {
                WishDao wish = wish(entries, command.id());
                wish.setStatus(flag(command) ? WishStatus.GIFTED : WishStatus.AVAILABLE);
                wish.setReservedAt(null);
                wish.setReservedUntil(null);
                wishes.save(wish);
            }
            case "setFavorite" -> {
                WishDao wish = wish(entries, command.id());
                wish.setFavorite(flag(command));
                wishes.save(wish);
            }
            case "moveWish" -> {
                WishDao wish = wish(entries, command.id());
                wish.setWishlistId(list(owned, command.listId()).getId());
                checkHint(wish, wish.getCatalogHint(), entries);
                wishes.save(wish);
            }
            case "linkCatalog" -> {
                WishDao wish = wish(entries, command.id());
                String hint = hint(command.catalogId());
                checkHint(wish, hint, entries);
                wish.setCatalogHint(hint);
                wishes.save(wish);
            }
            default -> throw bad();
        }
        lists.flush();
        wishes.flush();
        return new Result(snapshot(ownerId), resultId);
    }

    // PostgreSQL transaction-scoped lock serializes web commands for one owner.
    private void lock(long ownerId) {
        if (ownerId <= 0) throw bad();
        jdbc.queryForObject("SELECT 1 FROM pg_advisory_xact_lock(?)", Integer.class, ownerId);
    }

    private List<WishlistDao> ownedLists(long ownerId) {
        return lists.findByOwnerId(ownerId).stream().sorted(Comparator.comparing(WishlistDao::getId)).toList();
    }

    private List<WishDao> ownedWishes(List<WishlistDao> owned) {
        return owned.isEmpty() ? List.of() : wishes.findByWishlistIdIn(owned.stream().map(WishlistDao::getId).toList());
    }

    private Snapshot snapshot(long ownerId) {
        List<WishlistDao> owned = ownedLists(ownerId);
        return new Snapshot(
                owned.stream().map(l -> new ListView(l.getId().toString(), l.getName(),
                        l.getAccessRights().name().toLowerCase(Locale.ROOT), or(l.getMode(), "personal"))).toList(),
                ownedWishes(owned).stream().sorted(Comparator.comparing(WishDao::getId)).map(this::view).toList());
    }

    private WishView view(WishDao w) {
        String url = w.getProductUrl() != null ? w.getProductUrl() :
                w.getReference() == null ? "" : w.getReference().getReference();
        return new WishView(w.getId().toString(), w.getWishlistId().toString(), w.getName(),
                or(w.getCategory(), "Без категории"), w.getExpectedPrice(), or(w.getPhoto(), ""), url,
                or(w.getCustomImageUrl(), ""), or(w.getDescription(), ""), or(w.getPriority(), "normal"),
                w.getCatalogHint(), (w.getCreatedAt() == null ? Instant.EPOCH : w.getCreatedAt()).toString(),
                w.getStatus() == WishStatus.GIFTED ? "purchased" : "wanted", Boolean.TRUE.equals(w.getFavorite()), "");
    }

    private static WishlistDao list(List<WishlistDao> owned, String id) {
        long value = number(id);
        return owned.stream().filter(l -> l.getId().equals(value)).findFirst().orElseThrow(OwnerWishlistService::missing);
    }

    private static WishDao wish(List<WishDao> owned, String id) {
        long value = number(id);
        return owned.stream().filter(w -> w.getId().equals(value)).findFirst().orElseThrow(OwnerWishlistService::missing);
    }

    private static void writeList(WishlistDao target, ListDraft draft, List<WishlistDao> owned) {
        if (draft == null) throw bad();
        String title = required(draft.title(), 60);
        if (owned.stream().anyMatch(l -> !Objects.equals(l.getId(), target.getId()) && l.getName().equalsIgnoreCase(title)))
            throw conflict();
        if (!Set.of("private", "friends", "link", "public").contains(or(draft.visibility(), "")) ||
            !Set.of("personal", "shared").contains(or(draft.mode(), ""))) throw bad();
        target.setName(title);
        target.setAccessRights(AccessRights.valueOf(draft.visibility().toUpperCase(Locale.ROOT)));
        target.setMode(draft.mode());
    }

    private static void writeWish(WishDao target, WishDraft draft, List<WishDao> owned) {
        if (draft == null) throw bad();
        String category = optional(draft.category(), 60);
        Long price = draft.price();
        if (price != null && (price < 0 || price > 9_007_199_254_740_991L)) throw bad();
        if (!Set.of("low", "normal", "high").contains(or(draft.priority(), ""))) throw bad();
        String hint = hint(draft.catalogId());
        checkHint(target, hint, owned);
        target.setName(required(draft.title(), 120));
        target.setCategory(category.isEmpty() ? "Без категории" : category);
        target.setExpectedPrice(price);
        target.setPhoto(photo(draft.photo()));
        target.setProductUrl(url(draft.url()));
        target.setCustomImageUrl(url(draft.customImageUrl()));
        target.setDescription(optional(draft.note(), 1000));
        target.setPriority(draft.priority());
        target.setCatalogHint(hint); // UI hint only; no official catalog privileges.
    }

    private static void checkHint(WishDao target, String hint, List<WishDao> owned) {
        if (hint != null && owned.stream().anyMatch(w -> !Objects.equals(w.getId(), target.getId()) &&
                w.getWishlistId().equals(target.getWishlistId()) && hint.equals(w.getCatalogHint()))) throw conflict();
    }

    private static String hint(String value) {
        String clean = optional(value, 128);
        return clean.isEmpty() ? null : clean;
    }
    private static String photo(String value) {
        String clean = optional(value, 1_500_000);
        if (clean.isEmpty()) return clean;
        String prefix = "data:image/webp;base64,";
        if (!clean.startsWith(prefix)) throw bad();
        try {
            byte[] data = Base64.getDecoder().decode(clean.substring(prefix.length()));
            if (data.length < 12 || data[0]!='R' || data[1]!='I' || data[2]!='F' || data[3]!='F' ||
                    data[8]!='W' || data[9]!='E' || data[10]!='B' || data[11]!='P') throw bad();
        } catch (IllegalArgumentException ex) { throw bad(); }
        return clean;
    }
    private static String url(String value) {
        String clean = optional(value, 2048);
        if (clean.isEmpty()) return clean;
        try {
            URI uri = URI.create(clean);
            if ((! "http".equalsIgnoreCase(uri.getScheme()) && ! "https".equalsIgnoreCase(uri.getScheme())) ||
                uri.getHost() == null || uri.getRawUserInfo() != null) throw bad();
        } catch (IllegalArgumentException ex) { throw bad(); }
        return clean;
    }
    private static String requestId(Command c) {
        try { return UUID.fromString(c.requestId()).toString(); }
        catch (RuntimeException ex) { throw bad(); }
    }
    private static boolean flag(Command c) {
        if (c.flag() == null) throw bad();
        return c.flag();
    }
    private static long number(String id) {
        try {
            long value = Long.parseLong(id);
            if (value <= 0) throw bad();
            return value;
        } catch (NumberFormatException ex) { throw bad(); }
    }
    private static String required(String value, int max) {
        String clean = optional(value, max);
        if (clean.isEmpty()) throw bad();
        return clean;
    }
    private static String optional(String value, int max) {
        String clean = value == null ? "" : value.strip();
        if (clean.length() > max || clean.indexOf(0) >= 0) throw bad();
        return clean;
    }
    private static String or(String value, String fallback) { return value == null ? fallback : value; }
    private static ResponseStatusException bad() { return new ResponseStatusException(HttpStatus.BAD_REQUEST); }
    private static ResponseStatusException missing() { return new ResponseStatusException(HttpStatus.NOT_FOUND); }
    private static ResponseStatusException conflict() { return new ResponseStatusException(HttpStatus.CONFLICT); }
}
