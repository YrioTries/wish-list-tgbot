package ru.javabot.user.auth;

import java.io.Serializable;
import java.security.Principal;

/**
 * Локальная идентичность пользователя, помещаемая Spring Security в SecurityContext.
 * userId — внутренний ID в базе Wishly; telegramId — внешний ID Telegram.
 * В сессию не попадают токены Telegram, пароль или initData.
 */
public record WishlyPrincipal(long userId, long telegramId) implements Principal, Serializable {
    public WishlyPrincipal {
        if (userId <= 0 || telegramId <= 0) {
            throw new IllegalArgumentException("Invalid account identity");
        }
    }

    @Override
    public String getName() {
        return Long.toString(userId);
    }
}
