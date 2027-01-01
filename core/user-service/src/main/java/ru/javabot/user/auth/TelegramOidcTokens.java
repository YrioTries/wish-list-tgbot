package ru.javabot.user.auth;

import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;

import java.math.BigInteger;
import java.time.Clock;
import java.time.Instant;

/**
 * Извлечение локальной идентичности из уже проверенного Spring Security ID Token.
 * Подпись RS256/JWKS, issuer, audience, state и nonce проверяет штатный OAuth2/OIDC-клиент.
 * Здесь не выполняется ручная проверка подписи JWT.
 */
final class TelegramOidcTokens {
    private TelegramOidcTokens() {}

    static TelegramIdentity toIdentity(OidcIdToken verified, Clock clock) {
        Instant now = clock.instant();
        Instant issued = verified.getIssuedAt();
        Instant expires = verified.getExpiresAt();

        // Дополнительные ограничения Wishly: не допускаем истекший токен
        // даже в пределах стандартного допуска времени библиотеки.
        if (issued == null || expires == null || !expires.isAfter(now)
                || !expires.isAfter(issued) || issued.isAfter(now.plusSeconds(30))
                || issued.isBefore(now.minusSeconds(600))) {
            throw invalid();
        }

        // sub — OIDC-идентификатор; для объединения с Mini App нужен именно числовой id.
        Object raw = verified.getClaims().get("id");
        long id;
        if (raw instanceof BigInteger big) {
            if (big.signum() <= 0 || big.bitLength() > 63) throw invalid();
            id = big.longValue();
        } else if (raw instanceof Integer || raw instanceof Long || raw instanceof Short || raw instanceof Byte) {
            id = ((Number) raw).longValue();
        } else {
            throw invalid();
        }
        if (id <= 0) throw invalid();

        Object name = verified.getClaims().get("name");
        return new TelegramIdentity(id, name instanceof String text ? text : "", issued);
    }

    private static OAuth2AuthenticationException invalid() {
        return new OAuth2AuthenticationException(new OAuth2Error("invalid_id_token"),
                "Invalid Telegram identity");
    }
}
