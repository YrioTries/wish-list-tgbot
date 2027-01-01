package ru.javabot.user.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.registration.InMemoryClientRegistrationRepository;
import org.springframework.security.oauth2.core.AuthorizationGrantType;
import org.springframework.security.oauth2.core.ClientAuthenticationMethod;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;
import ru.javabot.user.controller.WebAuthController;

import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.HashMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * Тестируем полный OAuth2/OIDC callback Spring Security с локальным поставщиком токенов.
 * Сеть Telegram и настоящие секреты не используются. Ключ RSA создаётся в тесте.
 */
@SpringJUnitConfig(TelegramOidcFlowTest.Beans.class)
@WebAppConfiguration
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS) // Закрываем локальный HTTP-сервер после тестов.
@TestPropertySource(properties = {"WISHLY_SESSION_SECURE=false"})
class TelegramOidcFlowTest {
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final String CLIENT = "123456";
    private static final String ISSUER = "https://oauth.telegram.org";
    @Autowired private WebApplicationContext context;
    @Autowired private IdpFixture idp;
    private MockMvc mvc;

    @BeforeEach
    void init() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    private record Pending(MockHttpSession session, String state, String nonce) {}

    private Pending start() throws Exception {
        var result = mvc.perform(get("/api/auth/web/authorize/telegram")).andReturn();
        assertEquals(302, result.getResponse().getStatus());
        var url = URI.create(result.getResponse().getRedirectedUrl());
        Map<String, String> parameters = new HashMap<>();
        for (String part : url.getRawQuery().split("&")) {
            String[] pair = part.split("=", 2);
            parameters.put(URLDecoder.decode(pair[0], StandardCharsets.UTF_8),
                    URLDecoder.decode(pair[1], StandardCharsets.UTF_8));
        }
        assertEquals("S256", parameters.get("code_challenge_method"));
        assertNotNull(parameters.get("nonce"));
        assertNotNull(parameters.get("state"));
        return new Pending((MockHttpSession) result.getRequest().getSession(false),
                parameters.get("state"), parameters.get("nonce"));
    }

    private ObjectNode claims(Pending pending) {
        long now = Instant.now().getEpochSecond();
        return JSON.createObjectNode().put("iss", ISSUER).put("aud", CLIENT)
                .put("sub", "opaque-subject").put("nonce", pending.nonce())
                .put("id", 9123456789L).put("name", "OIDC user")
                .put("iat", now - 1).put("exp", now + 120);
    }

    private MvcResult callback(Pending pending, String jwt) throws Exception {
        idp.token = jwt;
        return mvc.perform(get("/api/auth/web/callback").session(pending.session())
                .param("state", pending.state()).param("code", "fixture-code")).andReturn();
    }

    @Test
    void verifiedJwtCreatesLocalSecurityContextWithoutForeignTokens() throws Exception {
        var pending = start();
        String idBefore = pending.session().getId();
        var result = callback(pending, idp.sign(claims(pending)));
        assertEquals(303, result.getResponse().getStatus());
        assertEquals("/", result.getResponse().getHeader("Location"));
        assertNotEquals(idBefore, pending.session().getId());
        var context = (SecurityContext) pending.session().getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        var principal = assertInstanceOf(WishlyPrincipal.class, context.getAuthentication().getPrincipal());
        assertEquals(9123456789L, principal.telegramId());
        assertNull(context.getAuthentication().getCredentials());
        assertEquals(200, mvc.perform(get("/api/session").session(pending.session()))
                .andReturn().getResponse().getStatus());
        // Повторный callback не должен снова использовать одноразовый authorization request.
        var replay = callback(pending, idp.sign(claims(pending)));
        assertEquals("/?login=failed", replay.getResponse().getHeader("Location"));
    }

    @Test
    void frameworkRejectsBadNonceIssuerAudienceSignatureAndExpiredToken() throws Exception {
        for (String bad : new String[] {"nonce", "issuer", "audience", "signature", "expired", "no-id", "algorithm"}) {
            var pending = start();
            var claims = claims(pending);
            switch (bad) {
                case "nonce" -> claims.put("nonce", "wrong-nonce");
                case "issuer" -> claims.put("iss", "https://unrelated.invalid");
                case "audience" -> claims.put("aud", "another-client");
                case "expired" -> claims.put("exp", Instant.now().minusSeconds(1).getEpochSecond());
                case "no-id" -> claims.remove("id");
            }
            String jwt = idp.sign(claims);
            if ("signature".equals(bad)) {
                String[] parts = jwt.split("\\.");
                parts[1] = base64(JSON.writeValueAsBytes(claims.put("id", 5)));
                jwt = String.join(".", parts); // подпись оставляем старой
            }
            if ("algorithm".equals(bad)) {
                String[] parts = jwt.split("\\.");
                parts[0] = base64(JSON.writeValueAsBytes(Map.of("alg", "none", "kid", "fixture")));
                jwt = String.join(".", parts);
            }
            var result = callback(pending, jwt);
            assertEquals(303, result.getResponse().getStatus(), bad);
            assertEquals("/?login=failed", result.getResponse().getHeader("Location"), bad);
            assertEquals(401, mvc.perform(get("/api/session").session(pending.session()))
                    .andReturn().getResponse().getStatus(), bad);
        }
    }

    private static String base64(byte[] value) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
    }

    @Configuration
    @EnableWebMvc
    @Import({SecurityConfig.class, WebAuthController.class, WebSessionService.class,
            WishlyAccountService.class, TelegramAuthenticationProvider.class})
    static class Beans {
        @Bean ObjectMapper json() { return new ObjectMapper(); }
        @Bean TelegramInitDataVerifier verifier(ObjectMapper json) {
            return new TelegramInitDataVerifier(json, "123456:unit-test-not-a-real-token",
                    java.time.Clock.systemUTC());
        }
        @Bean SecurityFlowTest.InMemoryAccounts accounts() {
            return new SecurityFlowTest.InMemoryAccounts();
        }
        @Bean(destroyMethod = "close") IdpFixture idp() throws Exception { return new IdpFixture(); }
        @Bean TelegramWebLoginService web(IdpFixture idp) {
            // Подмена исключительно в тестовой конфигурации, не в production-коде.
            return new TelegramWebLoginService("", "", "", "") {
                @Override public boolean isConfigured() { return true; }
                @Override public ClientRegistrationRepository registrations() {
                    return new InMemoryClientRegistrationRepository(
                            ClientRegistration.withRegistrationId("telegram").clientId(CLIENT)
                                    .clientSecret("fixture").clientName("Telegram")
                                    .clientAuthenticationMethod(ClientAuthenticationMethod.CLIENT_SECRET_BASIC)
                                    .authorizationGrantType(AuthorizationGrantType.AUTHORIZATION_CODE)
                                    .redirectUri("https://wishly.invalid/api/auth/web/callback")
                                    .scope("openid", "profile").issuerUri(ISSUER)
                                    .authorizationUri(ISSUER + "/auth")
                                    .tokenUri(idp.url("/token")).jwkSetUri(idp.url("/jwks"))
                                    .userNameAttributeName("sub").build());
                }
            };
        }
    }

    static class IdpFixture implements AutoCloseable {
        private final HttpServer server;
        private final KeyPair keys;
        volatile String token;

        IdpFixture() throws Exception {
            KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
            generator.initialize(2048);
            keys = generator.generateKeyPair();
            var publicKey = (RSAPublicKey) keys.getPublic();
            var jwks = JSON.createObjectNode();
            jwks.putArray("keys").addObject().put("kid", "fixture").put("kty", "RSA")
                    .put("use", "sig").put("alg", "RS256")
                    .put("n", unsigned(publicKey.getModulus().toByteArray()))
                    .put("e", unsigned(publicKey.getPublicExponent().toByteArray()));
            byte[] jwksBytes = JSON.writeValueAsBytes(jwks);
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            server.createContext("/jwks", exchange -> {
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, jwksBytes.length);
                try (var body = exchange.getResponseBody()) { body.write(jwksBytes); }
            });
            server.createContext("/token", exchange -> {
                try (var in = exchange.getRequestBody()) { in.readAllBytes(); }
                byte[] response = JSON.writeValueAsBytes(Map.of("access_token", "fixture",
                        "token_type", "Bearer", "expires_in", 120, "id_token", token));
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, response.length);
                try (var out = exchange.getResponseBody()) { out.write(response); }
            });
            server.start();
        }

        String url(String path) { return "http://127.0.0.1:" + server.getAddress().getPort() + path; }

        String sign(ObjectNode claims) throws Exception {
            var header = JSON.createObjectNode().put("alg", "RS256").put("kid", "fixture");
            String data = base64(JSON.writeValueAsBytes(header)) + "." + base64(JSON.writeValueAsBytes(claims));
            Signature signature = Signature.getInstance("SHA256withRSA");
            signature.initSign(keys.getPrivate());
            signature.update(data.getBytes(StandardCharsets.US_ASCII));
            return data + "." + base64(signature.sign());
        }

        private static String unsigned(byte[] bytes) {
            return base64(bytes[0] == 0 ? java.util.Arrays.copyOfRange(bytes, 1, bytes.length) : bytes);
        }

        @Override public void close() { server.stop(0); }
    }
}
