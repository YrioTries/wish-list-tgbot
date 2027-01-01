package ru.javabot.user.auth;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

/** Проверяем только правила Wishly для уже криптографически проверенного Spring Security токена. */
class TelegramOidcTokensTest {
    private static final Instant NOW = Instant.parse("2026-12-29T12:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    private OidcIdToken verifiedToken(Object id, Instant issued, Instant expires) {
        return new OidcIdToken("already-verified-test-token", issued, expires, Map.of(
                "id", id, "sub", "opaque-subject-not-numeric-telegram-id", "name", "Лира Тест"));
    }

    @Test
    void usesNumericIdNotOidcSubject() {
        var result = TelegramOidcTokens.toIdentity(
                verifiedToken(9123456789L, NOW.minusSeconds(30), NOW.plusSeconds(600)), CLOCK);
        assertEquals(9123456789L, result.id());
        assertEquals("Лира Тест", result.displayName());
    }

    @Test
    void rejectsExpiredFutureAndTooOldClaims() {
        assertThrows(OAuth2AuthenticationException.class, () -> TelegramOidcTokens.toIdentity(
                verifiedToken(42L, NOW.minusSeconds(60), NOW), CLOCK));
        assertThrows(OAuth2AuthenticationException.class, () -> TelegramOidcTokens.toIdentity(
                verifiedToken(42L, NOW.plusSeconds(31), NOW.plusSeconds(60)), CLOCK));
        assertThrows(OAuth2AuthenticationException.class, () -> TelegramOidcTokens.toIdentity(
                verifiedToken(42L, NOW.minusSeconds(601), NOW.plusSeconds(60)), CLOCK));
    }

    @Test
    void rejectsInvalidNumericIdentity() {
        for (Object id : new Object[] {0L, -1L, "42", 42.5}) {
            assertThrows(OAuth2AuthenticationException.class, () -> TelegramOidcTokens.toIdentity(
                    verifiedToken(id, NOW.minusSeconds(1), NOW.plusSeconds(60)), CLOCK));
        }
    }
}
