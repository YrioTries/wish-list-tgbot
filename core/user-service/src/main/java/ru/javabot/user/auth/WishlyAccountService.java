package ru.javabot.user.auth;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;
import ru.javabot.interaction_api.model.identity.dto.AccountProvider;
import ru.javabot.user.service.AccountIdentityService;

import java.util.List;

/** Общая точка преобразования проверенной Telegram-идентичности в аккаунт Wishly. */
@Service
public class WishlyAccountService {
    private final AccountIdentityService identities;

    public WishlyAccountService(AccountIdentityService identities) {
        this.identities = identities;
    }

    /**
     * Оба способа входа используют ту же таблицу привязок, что и Telegram-бот.
     * Вызывать только после криптографической проверки внешней идентичности.
     */
    public WishlyPrincipal resolveVerifiedIdentity(TelegramIdentity identity) {
        var user = identities.getOrCreateUser(AccountProvider.TELEGRAM,
                Long.toString(identity.id()), identity.displayName());
        return new WishlyPrincipal(user.getId(), identity.id());
    }

    /** Минимальные права обычного пользователя. Роли администратора здесь не выдаются. */
    public Authentication authenticated(WishlyPrincipal principal) {
        return UsernamePasswordAuthenticationToken.authenticated(
                principal, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
    }
}
