package ru.javabot.user.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.user.dto.UpdateDisplayNameRequest;
import ru.javabot.user.auth.TelegramInitDataVerifier;
import ru.javabot.user.auth.TelegramWebLoginService;
import ru.javabot.user.auth.WebSessionService;
import ru.javabot.user.auth.WishlyPrincipal;

import java.net.URI;

/** HTTP-интерфейс входа и текущего аккаунта. Проверку прав выполняет SecurityFilterChain. */
@RestController
@RequestMapping("/api")
public class WebAuthController {
    private final TelegramInitDataVerifier miniApp;
    private final TelegramWebLoginService web;
    private final WebSessionService sessions;

    public WebAuthController(TelegramInitDataVerifier miniApp, TelegramWebLoginService web,
                             WebSessionService sessions) {
        this.miniApp = miniApp;
        this.web = web;
        this.sessions = sessions;
    }

    /** Spring генерирует CSRF-токен сессии; SPA отправляет его заголовком при POST/PATCH/DELETE. */
    @GetMapping("/auth/csrf")
    public CsrfResponse csrf(CsrfToken token) {
        return new CsrfResponse(token.getToken(), token.getHeaderName());
    }

    @PostMapping(value = "/auth/telegram", consumes = "application/json")
    public WebSessionService.Session authenticateTelegram(@Valid @RequestBody MiniAppRequest body,
            @AuthenticationPrincipal WishlyPrincipal previous, HttpServletRequest request,
            HttpServletResponse response) {
        if (!miniApp.isConfigured()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        // previous извлекается из SecurityContext, а не передаётся фронтендом.
        return sessions.authenticateTelegram(body.initData(), previous, request, response);
    }

    @PostMapping("/auth/web/start")
    public WebStart startWeb() {
        if (!web.isConfigured()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
        // Браузер перейдёт к штатному OAuth2AuthorizationRequestRedirectFilter.
        return new WebStart(web.authorizationUrl());
    }

    /** При настроенном OAuth2 этот URL перехватывает OAuth2LoginAuthenticationFilter. */
    @GetMapping("/auth/web/callback")
    public ResponseEntity<Void> webCallbackWhenDisabled() {
        return ResponseEntity.status(HttpStatus.SEE_OTHER).location(URI.create("/?login=failed")).build();
    }

    @GetMapping("/session")
    public WebSessionService.Session getSession(@AuthenticationPrincipal WishlyPrincipal principal,
                                                HttpServletRequest request, HttpServletResponse response) {
        return sessions.current(principal, request, response);
    }

    @PatchMapping(value = "/session", consumes = "application/json")
    public WebSessionService.Session changeDisplayName(@Valid @RequestBody UpdateDisplayNameRequest body,
            @AuthenticationPrincipal WishlyPrincipal principal, HttpServletRequest request,
            HttpServletResponse response) {
        return sessions.rename(principal, body, request, response);
    }

    // DELETE /api/session теперь обрабатывает стандартный LogoutFilter (см. SecurityConfig).
    public record MiniAppRequest(@NotBlank @Size(max = 16384) String initData) {}
    public record WebStart(String authorizationUrl) {}
    public record CsrfResponse(String token, String headerName) {}
}
