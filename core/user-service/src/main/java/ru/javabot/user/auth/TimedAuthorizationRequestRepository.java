package ru.javabot.user.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.client.web.HttpSessionOAuth2AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

/**
 * Дополняет штатное хранилище OAuth2-запросов ограничением срока входа (5 минут).
 * Spring Security проверяет state, сохраняет запрос в сессии и удаляет его при callback.
 */
final class TimedAuthorizationRequestRepository
        implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {
    static final String CREATED_AT = "wishly_created_at";
    private final HttpSessionOAuth2AuthorizationRequestRepository delegate =
            new HttpSessionOAuth2AuthorizationRequestRepository();
    private final Clock clock;

    TimedAuthorizationRequestRepository(Clock clock) {
        this.clock = clock;
    }

    @Override
    public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
        return fresh(delegate.loadAuthorizationRequest(request));
    }

    @Override
    public void saveAuthorizationRequest(OAuth2AuthorizationRequest authorizationRequest,
                                         HttpServletRequest request, HttpServletResponse response) {
        delegate.saveAuthorizationRequest(authorizationRequest, request, response);
    }

    @Override
    public OAuth2AuthorizationRequest removeAuthorizationRequest(HttpServletRequest request,
                                                                   HttpServletResponse response) {
        // Синхронизация защищает от двух параллельных callback одной сессии.
        var session = request.getSession(false);
        if (session == null) return null;
        synchronized (session) {
            return fresh(delegate.removeAuthorizationRequest(request, response));
        }
    }

    private OAuth2AuthorizationRequest fresh(OAuth2AuthorizationRequest request) {
        if (request == null) return null;
        Instant createdAt = request.getAttribute(CREATED_AT);
        Instant now = clock.instant();
        return createdAt != null && !createdAt.isAfter(now)
                && !createdAt.plus(Duration.ofMinutes(5)).isBefore(now) ? request : null;
    }
}
