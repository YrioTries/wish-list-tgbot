package ru.javabot.user.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import org.springframework.beans.factory.annotation.Autowired;
import ru.javabot.interaction_api.exeption.NotFoundException;
import ru.javabot.interaction_api.model.identity.dto.AccountProvider;
import ru.javabot.interaction_api.model.user.dto.*;
import ru.javabot.user.controller.AccountIdentityController;
import ru.javabot.user.controller.UserController;
import ru.javabot.user.controller.WebAuthController;
import ru.javabot.user.service.AccountIdentityService;
import ru.javabot.user.service.UserService;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * Проверки реальной цепочки фильтров Spring Security без PostgreSQL и Telegram.
 * Внешние идентичности подписываем тестовым токеном; пользовательское хранилище — in-memory.
 */
@SpringJUnitConfig(SecurityFlowTest.Beans.class)
@WebAppConfiguration
@TestPropertySource(properties = {
        "TELEGRAM_WEB_CLIENT_ID=123456",
        "TELEGRAM_WEB_CLIENT_SECRET=local-fixture",
        "TELEGRAM_WEB_REDIRECT_URI=https://wishly.invalid/api/auth/web/callback",
        "TELEGRAM_BOT_TOKEN=123456:unit-test-not-a-real-token",
        "WISHLY_SESSION_SECURE=false", "WISHLY_BOT_KEY=internal-fixture"
})
class SecurityFlowTest {
    private static final Instant NOW = Instant.parse("2026-12-29T12:00:00Z");
    private static final ObjectMapper JSON = new ObjectMapper();
    @Autowired private WebApplicationContext context;
    private MockMvc mvc;

    @BeforeEach
    void init() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    private MvcResult expect(MockHttpServletRequestBuilder request, int status) throws Exception {
        MvcResult result = mvc.perform(request).andReturn();
        assertEquals(status, result.getResponse().getStatus(), result.getResponse().getContentAsString());
        return result;
    }

    private record Browser(MockHttpSession session, String token) {}

    private Browser csrf(MockHttpSession previous) throws Exception {
        var request = get("/api/auth/csrf");
        if (previous != null) request.session(previous);
        MvcResult result = expect(request, 200);
        var body = JSON.readTree(result.getResponse().getContentAsString());
        assertEquals("X-CSRF-TOKEN", body.path("headerName").asText());
        return new Browser((MockHttpSession) result.getRequest().getSession(false), body.path("token").asText());
    }

    private String signed(long telegramId, Instant issued, String name) throws Exception {
        String user = JSON.writeValueAsString(Map.of("id", telegramId, "first_name", name));
        return TelegramInitDataVerifierTest.signed(Map.of(
                "user", user, "auth_date", Long.toString(issued.getEpochSecond())));
    }

    private MvcResult login(Browser browser, String data, int status) throws Exception {
        return expect(post("/api/auth/telegram").session(browser.session())
                .header("X-CSRF-TOKEN", browser.token()).contentType("application/json")
                .content(JSON.writeValueAsString(Map.of("initData", data))), status);
    }

    @Test
    void miniAppUsesSpringPrincipalRotatesSessionAndRequiresCsrf() throws Exception {
        expect(get("/api/session"), 401);
        String signed = signed(1001L, NOW, "Лира");
        expect(post("/api/auth/telegram").contentType("application/json")
                .content(JSON.writeValueAsString(Map.of("initData", signed))), 403);

        Browser before = csrf(null);
        String oldId = before.session().getId();
        login(before, signed + "a", 401);
        login(before, signed, 200);
        assertNotEquals(oldId, before.session().getId());
        var security = (SecurityContext) before.session().getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        var principal = (WishlyPrincipal) security.getAuthentication().getPrincipal();
        assertEquals(1001L, principal.telegramId());
        assertNull(security.getAuthentication().getCredentials());
        assertTrue(security.getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_USER")));
        expect(get("/api/session").session(before.session()), 200);
        // Старый токен инвалидируется после входа.
        expect(patch("/api/session").session(before.session()).header("X-CSRF-TOKEN", before.token())
                .contentType("application/json").content("{\"displayName\":\"New name\"}"), 403);
        Browser after = csrf(before.session());
        expect(patch("/api/session").session(after.session()).header("X-CSRF-TOKEN", after.token())
                .contentType("application/json").content("{\"displayName\":\"New name\"}"), 200);
        var result = expect(get("/api/session").session(after.session()), 200);
        assertEquals("New name", JSON.readTree(result.getResponse().getContentAsString())
                .path("user").path("displayName").asText());

        // Выход через LogoutFilter требует действующего токена и уничтожает сессию.
        expect(delete("/api/session").session(after.session()), 403);
        var logout = expect(delete("/api/session").session(after.session())
                .header("X-CSRF-TOKEN", after.token()), 204);
        assertTrue(after.session().isInvalid());
        assertTrue(logout.getResponse().getHeader("Set-Cookie").contains("Path=/api"));
        expect(get("/api/session"), 401);
    }

    @Test
    void staleIdentityOnlyContinuesSameAuthenticatedAccount() throws Exception {
        String expired = signed(2002L, NOW.minusSeconds(301), "Старый");
        Browser before = csrf(null);
        login(before, expired, 401);
        login(before, signed(2002L, NOW, "Текущий"), 200);
        Browser after = csrf(before.session());
        login(after, signed(2003L, NOW.minusSeconds(301), "Другой"), 401);
        login(after, expired, 200);
        expect(get("/api/session").session(after.session()), 200);
    }

    @Test
    void internalBotAndLegacyRoutesAreSeparatedFromPublicApi() throws Exception {
        String body = "{\"telegramUserId\":777,\"displayName\":\"Bot user\"}";
        expect(post("/internal/identities/telegram").contentType("application/json").content(body), 403);
        var bot = expect(post("/internal/identities/telegram").header("X-Wishly-Bot-Key", "internal-fixture")
                .contentType("application/json").content(body), 200);
        Browser browser = csrf(null);
        var mini = login(browser, signed(777L, NOW, "Telegram user"), 200);
        assertEquals(JSON.readTree(bot.getResponse().getContentAsString()).path("id").asLong(),
                JSON.readTree(mini.getResponse().getContentAsString()).path("user").path("id").asLong());
        expect(get("/users/777").session(browser.session()), 403);
        expect(get("/users/777"), 401);
        var token = csrf(browser.session());
        expect(patch("/api/session").session(browser.session()).header("X-CSRF-TOKEN", token.token())
                .header("Sec-Fetch-Site", "cross-site").contentType("application/json")
                .content("{\"displayName\":\"Wrong\"}"), 403);
    }

    @Test
    void websiteAuthorizationDelegatesToSpringOAuth2WithPkceAndState() throws Exception {
        Browser browser = csrf(null);
        var started = expect(post("/api/auth/web/start").session(browser.session())
                .header("X-CSRF-TOKEN", browser.token()), 200);
        String url = JSON.readTree(started.getResponse().getContentAsString()).path("authorizationUrl").asText();
        assertEquals("/api/auth/web/authorize/telegram", url);
        var redirect = expect(get(url).session(browser.session()), 302).getResponse().getRedirectedUrl();
        assertNotNull(redirect);
        assertTrue(redirect.startsWith("https://oauth.telegram.org/auth?"));
        assertTrue(redirect.contains("code_challenge_method=S256"));
        assertTrue(redirect.contains("code_challenge="));
        assertTrue(redirect.contains("nonce="));
        assertTrue(redirect.contains("state="));
        var rejected = expect(get("/api/auth/web/callback").session(browser.session())
                .param("state", "invalid").param("code", "fixture"), 303);
        assertEquals("/?login=failed", rejected.getResponse().getHeader("Location"));
        expect(get("/api/session").session(browser.session()), 401);
    }

    @Configuration
    @EnableWebMvc
    @Import({SecurityConfig.class, WebAuthController.class, AccountIdentityController.class,
            UserController.class, WebSessionService.class, WishlyAccountService.class,
            TelegramAuthenticationProvider.class, TelegramWebLoginService.class})
    static class Beans {
        @Bean ObjectMapper objectMapper() { return new ObjectMapper(); }
        @Bean TelegramInitDataVerifier verifier(ObjectMapper json) {
            return new TelegramInitDataVerifier(json, "123456:unit-test-not-a-real-token",
                    Clock.fixed(NOW, ZoneOffset.UTC));
        }
        // Тестовая реализация двух существующих сервисных интерфейсов, без реальной БД.
        @Bean InMemoryAccounts accounts() { return new InMemoryAccounts(); }
    }

    static class InMemoryAccounts implements UserService, AccountIdentityService {
        private final AtomicLong ids = new AtomicLong(100);
        private final Map<Long, UserDto> users = new ConcurrentHashMap<>();
        private final Map<String, Long> links = new ConcurrentHashMap<>();
        @Override public UserDto findByIdentity(AccountProvider p, String id) {
            return findUserById(links.get(p + ":" + id));
        }
        @Override public UserDto getOrCreateUser(AccountProvider p, String externalId, String name) {
            long id = links.computeIfAbsent(p + ":" + externalId, k -> {
                long assigned = ids.incrementAndGet();
                users.put(assigned, new UserDto(assigned, null, name));
                return assigned;
            });
            return users.get(id);
        }
        @Override public UserDto findUserById(Long id) {
            if (id == null || !users.containsKey(id)) throw new NotFoundException("not found");
            return users.get(id);
        }
        @Override public UserDto updateDisplayName(Long id, UpdateDisplayNameRequest body) {
            UserDto user = findUserById(id);
            user.setDisplayName(body.getDisplayName());
            return user;
        }
        @Override public UserDto createUser(CreateUserRequest body) { throw new UnsupportedOperationException(); }
        @Override public UserDto findUserByUsername(String name) { throw new UnsupportedOperationException(); }
        @Override public UserDto updateUsername(Long id, UpdateUsernameRequest body) { throw new UnsupportedOperationException(); }
    }
}
