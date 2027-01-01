package ru.javabot.user.auth;

import org.springframework.security.authentication.AbstractAuthenticationToken;

import java.util.List;

/**
 * Запрос аутентификации Mini App. Это ещё НЕ подтверждённый пользователь Spring Security.
 * previousPrincipal передаётся только сервером из текущего SecurityContext.
 */
public final class TelegramAuthenticationToken extends AbstractAuthenticationToken {
    private String initData;
    private final WishlyPrincipal previousPrincipal;

    public TelegramAuthenticationToken(String initData, WishlyPrincipal previousPrincipal) {
        super(List.of());
        this.initData = initData;
        this.previousPrincipal = previousPrincipal;
    }

    @Override
    public Object getCredentials() {
        return initData;
    }

    @Override
    public Object getPrincipal() {
        return null;
    }

    public WishlyPrincipal previousPrincipal() {
        return previousPrincipal;
    }

    // Не позволяем сделать непроверенный токен аутентифицированным простым изменением флага.
    @Override
    public void setAuthenticated(boolean authenticated) {
        if (authenticated) {
            throw new IllegalArgumentException("Authenticate through AuthenticationManager");
        }
        super.setAuthenticated(false);
    }

    @Override
    public void eraseCredentials() {
        super.eraseCredentials();
        initData = null;
    }
}
