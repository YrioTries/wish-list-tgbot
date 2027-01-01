package ru.javabot.user.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.oauth2.core.oidc.OidcScopes;
import org.springframework.stereotype.Service;

import java.net.URI;

/**
 * Конфигурация входа через Telegram на обычном сайте.
 * Сам OAuth2 Authorization Code Flow выполняет Spring Security, а не этот сервис.
 */
@Service
public class TelegramWebLoginService {
    public static final String REGISTRATION_ID = "telegram";
    public static final String AUTHORIZATION_BASE_URI = "/api/auth/web/authorize";
    public static final String CALLBACK_URI = "/api/auth/web/callback";
    private final ClientRegistrationRepository registrations;

    public TelegramWebLoginService(
            @Value("${TELEGRAM_WEB_CLIENT_ID:}") String clientId,
            @Value("${TELEGRAM_WEB_CLIENT_SECRET:}") String clientSecret,
            @Value("${TELEGRAM_WEB_REDIRECT_URI:}") String redirectUri,
            @Value("${TELEGRAM_BOT_TOKEN:}") String botToken) {
        // Без веб-конфигурации продолжают работать бот и Mini App.
        if (clientId.isBlank() || clientSecret.isBlank() || redirectUri.isBlank()) {
            registrations = null;
            return;
        }

        URI redirect = URI.create(redirectUri);
        // Только фиксированный HTTPS callback и тот же бот, что используется Mini App.
        if (!clientId.matches("[0-9]+") || redirect.getHost() == null
                || !"https".equals(redirect.getScheme()) || redirect.getUserInfo() != null
                || redirect.getQuery() != null || redirect.getFragment() != null
                || !CALLBACK_URI.equals(redirect.getPath())
                || (!botToken.isBlank() && !botToken.startsWith(clientId + ":"))) {
            throw new IllegalArgumentException("Invalid Telegram web login configuration");
        }

        // Явные официальные адреса Telegram. Фронтенд не может их подменить.
        // Email и номер телефона для входа не требуются.
        ClientRegistration telegram = ClientRegistration.withRegistrationId(REGISTRATION_ID)
                .clientId(clientId)
                .clientSecret(clientSecret)
                .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
                .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                .redirectUri(redirectUri)
                .scope(OidcScopes.OPENID, OidcScopes.PROFILE)
                .authorizationUri("https://oauth.telegram.org/auth")
                .tokenUri("https://oauth.telegram.org/token")
                .jwkSetUri("https://oauth.telegram.org/.well-known/jwks.json")
                .issuerUri("https://oauth.telegram.org")
                .userNameAttributeName("sub")
                .clientName("Telegram")
                .build();
        registrations = new InMemoryClientRegistrationRepository(telegram);
    }

    public boolean isConfigured() {
        return registrations != null;
    }

    public ClientRegistrationRepository registrations() {
        if (!isConfigured()) throw new IllegalStateException("Telegram website login is not configured");
        return registrations;
    }

    public String authorizationUrl() {
        return AUTHORIZATION_BASE_URI + "/" + REGISTRATION_ID;
    }
}
