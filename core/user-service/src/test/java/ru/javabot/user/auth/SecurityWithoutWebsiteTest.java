package ru.javabot.user.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.test.context.web.WebAppConfiguration;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Instant;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Telegram Mini App работает даже когда веб-клиент Telegram ещё не зарегистрирован. */
@SpringJUnitConfig(SecurityFlowTest.Beans.class)
@WebAppConfiguration
@TestPropertySource(properties = {"TELEGRAM_WEB_CLIENT_ID=", "TELEGRAM_WEB_CLIENT_SECRET=",
        "TELEGRAM_WEB_REDIRECT_URI=", "WISHLY_SESSION_SECURE=false", "WISHLY_BOT_KEY=fixture"})
class SecurityWithoutWebsiteTest {
    @Autowired private WebApplicationContext context;

    @Test
    void miniAppWorksWithOptionalWebLoginDisabled() throws Exception {
        var mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        var json = new ObjectMapper();
        var csrf = mvc.perform(get("/api/auth/csrf")).andReturn();
        assertEquals(200, csrf.getResponse().getStatus());
        var session = (MockHttpSession) csrf.getRequest().getSession(false);
        String token = json.readTree(csrf.getResponse().getContentAsString()).path("token").asText();

        var web = mvc.perform(post("/api/auth/web/start").session(session)
                .header("X-CSRF-TOKEN", token)).andReturn();
        assertEquals(503, web.getResponse().getStatus());

        String data = TelegramInitDataVerifierTest.signed(Map.of(
                "auth_date", Long.toString(Instant.parse("2026-12-29T12:00:00Z").getEpochSecond()),
                "user", "{\"id\":555,\"first_name\":\"Mini App\"}"));
        var mini = mvc.perform(post("/api/auth/telegram").session(session)
                .header("X-CSRF-TOKEN", token).contentType("application/json")
                .content(json.writeValueAsString(Map.of("initData", data)))).andReturn();
        assertEquals(200, mini.getResponse().getStatus());
        assertEquals(200, mvc.perform(get("/api/session").session(session))
                .andReturn().getResponse().getStatus());
    }
}
