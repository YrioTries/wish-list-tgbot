package ru.javabot.user.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

/**
 * Дополнительная защита браузерного API от межсайтовых изменяющих запросов.
 * Основную защиту CSRF выполняет Spring Security. Фильтр добавляется только
 * в SecurityFilterChain (не регистрируется повторно как servlet component).
 */
final class WebApiFilter extends OncePerRequestFilter {
    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS");

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith(request.getContextPath() + "/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        // OAuth2 callback — безопасный GET; Telegram Mini App обращается к API своего origin.
        String site = request.getHeader("Sec-Fetch-Site");
        if (!SAFE.contains(request.getMethod())
                && ("cross-site".equals(site) || "same-site".equals(site))) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        chain.doFilter(request, response);
    }
}
