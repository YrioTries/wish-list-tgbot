package ru.javabot.user.auth;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.DelegatingSecurityContextRepository;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.savedrequest.NullRequestCache;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

/**
 * Центральная конфигурация безопасности user-service.
 * Здесь определено, кто может вызвать endpoint и какие фильтры Spring Security
 * проверят запрос до контроллера.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {
    // Только этот внутренний endpoint уже защищён X-Wishly-Bot-Key в контроллере.
    private static final String BOT_PATH = "/internal/identities/telegram";

    /** AuthenticationManager направляет Mini App токены в наш AuthenticationProvider. */
    @Bean
    AuthenticationManager authenticationManager(TelegramAuthenticationProvider telegram) {
        return new ProviderManager(telegram);
    }

    /** Стандартное хранилище аутентификации Spring Security в HttpSession. */
    @Bean
    SecurityContextRepository securityContextRepository() {
        return new DelegatingSecurityContextRepository(
                new RequestAttributeSecurityContextRepository(),
                new HttpSessionSecurityContextRepository());
    }

    /** Сервер хранит CSRF-токен в сессии, клиент получает его через GET /api/auth/csrf. */
    @Bean
    HttpSessionCsrfTokenRepository csrfTokenRepository() {
        return new HttpSessionCsrfTokenRepository();
    }

    /**
     * При входе Mini App через контроллер вызываем те же стандартные стратегии,
     * что и при обычной аутентификации: новый ID сессии и новый CSRF-токен.
     */
    @Bean
    SessionAuthenticationStrategy miniAppSessionStrategy(HttpSessionCsrfTokenRepository csrf) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(),
                new CsrfAuthenticationStrategy(csrf)));
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http, SecurityContextRepository contextRepository,
            HttpSessionCsrfTokenRepository csrf, TelegramWebLoginService telegramWeb,
            WishlyAccountService accounts,
            @Value("${WISHLY_SESSION_SECURE:true}") boolean secureCookie) throws Exception {

        http
                // REST API не должно перенаправлять неавторизованного клиента на HTML-форму.
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .requestCache(cache -> cache.requestCache(new NullRequestCache()))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
                        .accessDeniedHandler((request, response, ex) ->
                                response.setStatus(HttpServletResponse.SC_FORBIDDEN)))

                // Framework восстанавливает Authentication из стандартного SecurityContext.
                .securityContext(context -> context
                        .securityContextRepository(contextRepository).requireExplicitSave(true))
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionFixation(fixation -> fixation.changeSessionId()))

                // CSRF не отключается для пользовательских запросов, включая вход и выход.
                // Исключение — точный внутренний маршрут бота с собственной секретной проверкой.
                .csrf(config -> config
                        .csrfTokenRepository(csrf)
                        .ignoringRequestMatchers(new AntPathRequestMatcher(BOT_PATH, "POST")))
                .addFilterBefore(new WebApiFilter(), CsrfFilter.class)
                .headers(headers -> headers
                        .referrerPolicy(policy -> policy.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER)))

                // Разрешения задаём явно: всё остальное закрыто по умолчанию.
                .authorizeHttpRequests(auth -> auth
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health", "/actuator/health/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/csrf",
                                TelegramWebLoginService.AUTHORIZATION_BASE_URI + "/telegram",
                                TelegramWebLoginService.CALLBACK_URI).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/telegram", "/api/auth/web/start",
                                BOT_PATH).permitAll()
                        .requestMatchers("/api/session", "/api/me/wishlists", "/api/me/wishlists/commands").hasRole("USER")
                        // Старый /users API не имел проверки прав на чужой ID.
                        // Не открываем его даже авторизованным пользователям.
                        .anyRequest().denyAll())

                // LogoutFilter очищает SecurityContext и HttpSession, затем удаляется cookie.
                .logout(logout -> logout
                        .logoutRequestMatcher(new AntPathRequestMatcher("/api/session", "DELETE"))
                        .addLogoutHandler(expireSessionCookie(secureCookie))
                        .logoutSuccessHandler((request, response, authentication) ->
                                response.setStatus(HttpServletResponse.SC_NO_CONTENT)));

        if (telegramWeb.isConfigured()) {
            // OAuth2 работает только при наличии Client ID, Client Secret и HTTPS callback.
            configureTelegramOidc(http, telegramWeb, accounts, contextRepository);
        }
        return http.build();
    }

    private static void configureTelegramOidc(HttpSecurity http, TelegramWebLoginService telegramWeb,
                                               WishlyAccountService accounts,
                                               SecurityContextRepository contextRepository) throws Exception {
        var registrations = telegramWeb.registrations();
        var resolver = new DefaultOAuth2AuthorizationRequestResolver(
                registrations, TelegramWebLoginService.AUTHORIZATION_BASE_URI);

        // Spring сам генерирует случайные state и nonce; добавляем PKCE даже для confidential client.
        resolver.setAuthorizationRequestCustomizer(builder -> {
            OAuth2AuthorizationRequestCustomizers.withPkce().accept(builder);
            builder.attributes(attributes -> attributes.put(
                    TimedAuthorizationRequestRepository.CREATED_AT, Instant.now()));
        });

        http.oauth2Login(oauth -> oauth
                .clientRegistrationRepository(registrations)
                .authorizedClientRepository(new DiscardAuthorizedClients())
                .authorizationEndpoint(endpoint -> endpoint
                        .authorizationRequestResolver(resolver)
                        .authorizationRequestRepository(new TimedAuthorizationRequestRepository(Clock.systemUTC())))
                .redirectionEndpoint(endpoint -> endpoint
                        .baseUri(TelegramWebLoginService.CALLBACK_URI))
                // Telegram предоставляет нужные claims непосредственно в ID Token.
                // Нет запроса к UserInfo и нет хранения access/refresh token.
                .userInfoEndpoint(endpoint -> endpoint.oidcUserService(request -> {
                    OidcIdToken token = request.getIdToken();
                    TelegramIdentity identity = TelegramOidcTokens.toIdentity(token, Clock.systemUTC());
                    return new VerifiedTelegramUser(accounts.resolveVerifiedIdentity(identity), token);
                }))
                .successHandler((request, response, authentication) -> {
                    // После стандартной OIDC-проверки меняем внешний principal
                    // на внутренний. В постоянном SecurityContext остаются только ID Wishly/Telegram.
                    if (!(authentication.getPrincipal() instanceof VerifiedTelegramUser user)) {
                        new org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler()
                                .logout(request, response, authentication);
                        redirect(response, "/?login=failed");
                        return;
                    }
                    var context = SecurityContextHolder.createEmptyContext();
                    context.setAuthentication(accounts.authenticated(user.wishlyPrincipal));
                    SecurityContextHolder.setContext(context);
                    contextRepository.saveContext(context, request, response);
                    redirect(response, "/");
                })
                .failureHandler((request, response, exception) ->
                        redirect(response, "/?login=failed")));

        // OidcIdTokenDecoderFactory по умолчанию проверяет подпись RS256,
        // получает ключи только с настроенного JWKS и проверяет обязательные OIDC claims.
    }

    private static void redirect(HttpServletResponse response, String location) {
        response.setStatus(HttpServletResponse.SC_SEE_OTHER);
        response.setHeader(HttpHeaders.LOCATION, location);
    }

    private static LogoutHandler expireSessionCookie(boolean secureCookie) {
        return (request, response, authentication) -> response.addHeader(HttpHeaders.SET_COOKIE,
                ResponseCookie.from("WISHLY_SESSION", "").httpOnly(true).secure(secureCookie)
                        .path("/api").sameSite("Lax").maxAge(0).build().toString());
    }

    /** Временный OIDC principal используется только внутри успешного OAuth2-входа. */
    private static final class VerifiedTelegramUser extends DefaultOidcUser {
        private final WishlyPrincipal wishlyPrincipal;

        VerifiedTelegramUser(WishlyPrincipal wishlyPrincipal, OidcIdToken token) {
            super(List.of(new OidcUserAuthority(token)), token);
            this.wishlyPrincipal = wishlyPrincipal;
        }
    }

    /** Wishly не вызывает Telegram API от имени пользователя, поэтому токены не сохраняем. */
    private static final class DiscardAuthorizedClients implements OAuth2AuthorizedClientRepository {
        @Override
        public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(
                String registrationId, org.springframework.security.core.Authentication principal,
                HttpServletRequest request) {
            return null;
        }

        @Override
        public void saveAuthorizedClient(OAuth2AuthorizedClient client,
                                         org.springframework.security.core.Authentication principal,
                                         HttpServletRequest request, HttpServletResponse response) {
            // Нам нужна только подтверждённая идентичность, а не OAuth access token.
        }

        @Override
        public void removeAuthorizedClient(String registrationId,
                                           org.springframework.security.core.Authentication principal,
                                           HttpServletRequest request, HttpServletResponse response) {
            // Хранилище отсутствует.
        }
    }
}
