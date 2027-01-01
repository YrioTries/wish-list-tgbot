package ru.javabot.user.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.exeption.NotFoundException;
import ru.javabot.interaction_api.model.user.dto.UpdateDisplayNameRequest;
import ru.javabot.interaction_api.model.user.dto.UserDto;
import ru.javabot.user.service.UserService;

/**
 * Серверная сессия через Spring Security. Больше не записываем userId/telegramId
 * в собственные атрибуты HttpSession: идентичность находится в SecurityContext.
 */
@Service
public class WebSessionService {
    private final AuthenticationManager authenticationManager;
    private final SessionAuthenticationStrategy miniAppSessionStrategy;
    private final SecurityContextRepository contextRepository;
    private final UserService users;

    public WebSessionService(AuthenticationManager authenticationManager,
                             @Qualifier("miniAppSessionStrategy") SessionAuthenticationStrategy miniAppSessionStrategy,
                             SecurityContextRepository contextRepository, UserService users) {
        this.authenticationManager = authenticationManager;
        this.miniAppSessionStrategy = miniAppSessionStrategy;
        this.contextRepository = contextRepository;
        this.users = users;
    }

    public Session authenticateTelegram(String initData, WishlyPrincipal previous,
                                        HttpServletRequest request, HttpServletResponse response) {
        try {
            // AuthenticationManager передаёт непроверенные данные TelegramAuthenticationProvider.
            var authentication = authenticationManager.authenticate(
                    new TelegramAuthenticationToken(initData, previous));
            WishlyPrincipal principal = (WishlyPrincipal) authentication.getPrincipal();

            // Проверяем существование пользователя до создания/обновления контекста.
            Session result = current(principal, request, response);
            miniAppSessionStrategy.onAuthentication(authentication, request, response);

            // Явно сохраняем стандартный SecurityContext, т.к. вход инициирован контроллером,
            // а не одним из стандартных authentication filters.
            var context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            contextRepository.saveContext(context, request, response);
            return result;
        } catch (AuthenticationException ex) {
            // Не отдаём клиенту сведения о подписи или внешнем токене.
            throw unauthorized();
        }
    }

    public Session current(WishlyPrincipal principal, HttpServletRequest request, HttpServletResponse response) {
        try {
            return session(users.findUserById(requireUserId(principal)));
        } catch (NotFoundException ex) {
            invalidate(request, response);
            throw unauthorized();
        }
    }

    public Session rename(WishlyPrincipal principal, UpdateDisplayNameRequest body,
                          HttpServletRequest request, HttpServletResponse response) {
        try {
            return session(users.updateDisplayName(requireUserId(principal), body));
        } catch (NotFoundException ex) {
            invalidate(request, response);
            throw unauthorized();
        }
    }

    private static long requireUserId(WishlyPrincipal principal) {
        // ID берём исключительно из аутентифицированного principal, никогда из тела запроса.
        if (principal == null) throw unauthorized();
        return principal.userId();
    }

    private void invalidate(HttpServletRequest request, HttpServletResponse response) {
        // Если запись пользователя удалена, очищаем и старую сессию.
        var logout = new SecurityContextLogoutHandler();
        logout.setSecurityContextRepository(contextRepository);
        logout.logout(request, response, SecurityContextHolder.getContext().getAuthentication());
    }

    private static Session session(UserDto user) {
        String name = user.getDisplayName();
        return new Session(new SessionUser(user.getId().toString(),
                name == null || name.isBlank() ? "Пользователь Wishly" : name));
    }

    private static ResponseStatusException unauthorized() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    public record Session(SessionUser user) {}
    public record SessionUser(String id, String displayName) {}
}
