package ru.javabot.user.auth;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class TelegramWebLoginServiceTest {
    @Test
    void websiteLoginIsOptionalAndMustUseSameBotAndHttpsCallback() {
        assertFalse(new TelegramWebLoginService("", "", "", "123456:fixture").isConfigured());
        assertTrue(new TelegramWebLoginService("123456", "fixture",
                "https://wishly.invalid/api/auth/web/callback", "123456:fixture").isConfigured());
        assertThrows(IllegalArgumentException.class, () -> new TelegramWebLoginService("123457", "fixture",
                "https://wishly.invalid/api/auth/web/callback", "123456:fixture"));
        assertThrows(IllegalArgumentException.class, () -> new TelegramWebLoginService("123456", "fixture",
                "http://wishly.invalid/api/auth/web/callback", "123456:fixture"));
    }

    @Test
    void authorizationRequestExpiresAndCanOnlyBeConsumedOnce() {
        Instant now = Instant.parse("2026-12-29T12:00:00Z");
        var repo = new TimedAuthorizationRequestRepository(Clock.fixed(now, ZoneOffset.UTC));
        var request = new MockHttpServletRequest();
        var response = new MockHttpServletResponse();
        var old = authorization(now.minusSeconds(301));
        repo.saveAuthorizationRequest(old, request, response);
        request.setParameter("state", "fixture-state");
        assertNull(repo.removeAuthorizationRequest(request, response));

        var fresh = authorization(now.minusSeconds(60));
        repo.saveAuthorizationRequest(fresh, request, response);
        request.setParameter("state", "wrong");
        assertNull(repo.removeAuthorizationRequest(request, response));
        request.setParameter("state", "fixture-state");
        assertSame(fresh, repo.removeAuthorizationRequest(request, response));
        assertNull(repo.removeAuthorizationRequest(request, response));
    }

    private static OAuth2AuthorizationRequest authorization(Instant createdAt) {
        return OAuth2AuthorizationRequest.authorizationCode()
                .authorizationUri("https://oauth.telegram.org/auth")
                .clientId("123456").state("fixture-state")
                .attributes(attrs -> attrs.put(TimedAuthorizationRequestRepository.CREATED_AT, createdAt))
                .build();
    }
}
