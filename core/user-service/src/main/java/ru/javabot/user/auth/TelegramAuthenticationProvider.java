package ru.javabot.user.auth;

import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Пользовательский провайдер Spring Security: Telegram Mini App передаёт initData,
 * а не логин/пароль. Провайдер проверяет их и возвращает Authentication с ROLE_USER.
 */
@Component
public class TelegramAuthenticationProvider implements AuthenticationProvider {
    private final TelegramInitDataVerifier verifier;
    private final WishlyAccountService accounts;

    public TelegramAuthenticationProvider(TelegramInitDataVerifier verifier, WishlyAccountService accounts) {
        this.verifier = verifier;
        this.accounts = accounts;
    }

    @Override
    public Authentication authenticate(Authentication authentication) {
        if (!(authentication instanceof TelegramAuthenticationToken token)) {
            return null;
        }
        try {
            TelegramIdentity identity;
            try {
                identity = verifier.verify((String) token.getCredentials());
            } catch (IllegalArgumentException ex) {
                // Не раскрываем initData или причину ошибки клиенту.
                throw new BadCredentialsException("Invalid Telegram authorization");
            }

            // Просроченная подпись подходит лишь для уже открытой сессии ТОГО ЖЕ аккаунта.
            // Она никогда не создаёт новый аккаунт или новую авторизацию.
            if (!verifier.isFresh(identity)) {
                WishlyPrincipal previous = token.previousPrincipal();
                if (previous == null || previous.telegramId() != identity.id()) {
                    throw new BadCredentialsException("Invalid Telegram authorization");
                }
                return accounts.authenticated(previous);
            }

            // Сначала проверка Telegram, затем безопасное сопоставление с записью в БД.
            return accounts.authenticated(accounts.resolveVerifiedIdentity(identity));
        } finally {
            // Исходные данные авторизации не должны оставаться в Authentication.
            token.eraseCredentials();
        }
    }

    @Override
    public boolean supports(Class<?> authentication) {
        return TelegramAuthenticationToken.class.isAssignableFrom(authentication);
    }
}
