package ru.javabot.user;

import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.exeption.NotFoundException;
import ru.javabot.interaction_api.model.identity.dto.TelegramUserRequest;
import ru.javabot.user.controller.AccountIdentityController;
import ru.javabot.user.dao.AccountIdentityDao;
import ru.javabot.user.dao.UserDao;
import ru.javabot.user.dao.UserMapper;
import ru.javabot.user.repository.AccountIdentityRepository;
import ru.javabot.user.repository.UserRepository;
import ru.javabot.user.service.AccountIdentityServiceImpl;

import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.function.BiFunction;

import static org.junit.jupiter.api.Assertions.*;
import static ru.javabot.interaction_api.model.identity.dto.AccountProvider.*;

class AccountIdentityServiceImplTest {
    private final Map<String, AccountIdentityDao> rows = new HashMap<>();
    private int saves;
    private int rollbacks;
    private boolean conflict;
    private boolean winner;
    private final AccountIdentityServiceImpl service = new AccountIdentityServiceImpl(
            stub(AccountIdentityRepository.class, (method, args) -> {
                if (method.equals("findByProviderAndExternalId")) {
                    return Optional.ofNullable(rows.get(args[0] + "/" + args[1]));
                }
                assertEquals("saveAndFlush", method);
                AccountIdentityDao row = (AccountIdentityDao) args[0];
                String key = row.getProvider() + "/" + row.getExternalId();
                if (conflict) {
                    if (winner) {
                        rows.put(key, AccountIdentityDao.builder().user(UserDao.builder().id(88L).build()).build());
                    }
                    throw new DataIntegrityViolationException("simulated failure");
                }
                rows.put(key, row);
                return row;
            }),
            stub(UserRepository.class, (method, args) -> {
                assertEquals("save", method);
                UserDao user = (UserDao) args[0];
                user.setId((long) ++saves);
                return user;
            }),
            Mappers.getMapper(UserMapper.class),
            stub(PlatformTransactionManager.class, (method, args) -> {
                if (method.equals("rollback")) {
                    rollbacks++;
                }
                return method.equals("getTransaction") ? new SimpleTransactionStatus() : null;
            }));

    private static <T> T stub(Class<T> type, BiFunction<String, Object[], Object> handler) {
        return type.cast(Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[]{type},
                (proxy, method, args) -> handler.apply(method.getName(), args)));
    }

    @Test
    void repeatPreservesProfile() {
        var first = service.getOrCreateUser(TELEGRAM, "42", " Alice ");
        var second = service.getOrCreateUser(TELEGRAM, "42", "New name");
        assertEquals(first.getId(), second.getId());
        assertEquals("Alice", second.getDisplayName());
        assertNull(first.getUsername());
        assertEquals(1, saves);
    }

    @Test
    void missingNameIsAllowed() {
        assertNull(service.getOrCreateUser(TELEGRAM, "42", null).getDisplayName());
        assertEquals(1L, service.findByIdentity(TELEGRAM, "42").getId());
    }

    @Test
    void providerIsPartOfKey() {
        assertNotEquals(service.getOrCreateUser(TELEGRAM, "42", null).getId(),
                service.getOrCreateUser(GOOGLE, "42", null).getId());
    }

    @Test
    void lookupDoesNotRegister() {
        assertThrows(NotFoundException.class, () -> service.findByIdentity(TELEGRAM, "42"));
        assertEquals(0, saves);
    }

    @Test
    void readsWinnerAfterSimulatedConflict() {
        conflict = true;
        winner = true;
        assertEquals(88L, service.getOrCreateUser(TELEGRAM, "42", null).getId());
        assertEquals(1, rollbacks);
    }

    @Test
    void unrelatedFailurePropagates() {
        conflict = true;
        assertThrows(DataIntegrityViolationException.class,
                () -> service.getOrCreateUser(TELEGRAM, "42", null));
    }

    @Test
    void internalKeyRequired() {
        var controller = new AccountIdentityController(service, "test-key");
        var request = new TelegramUserRequest(442L, "Alice");
        assertThrows(ResponseStatusException.class, () -> controller.resolveTelegram("", request));
        assertEquals(0, saves);
        assertEquals(1L, controller.resolveTelegram("test-key", request).getId());
        assertTrue(rows.containsKey("TELEGRAM/442"));
    }
}
