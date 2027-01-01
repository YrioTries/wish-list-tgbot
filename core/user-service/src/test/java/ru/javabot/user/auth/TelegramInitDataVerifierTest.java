package ru.javabot.user.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.*;

class TelegramInitDataVerifierTest {
    private static final String TOKEN = "123456:unit-test-not-a-real-token";
    private static final Instant NOW = Instant.parse("2026-12-29T12:00:00Z");
    private final TelegramInitDataVerifier verifier = new TelegramInitDataVerifier(
            new ObjectMapper(), TOKEN, Clock.fixed(NOW, ZoneOffset.UTC));

    static String signed(Map<String, String> fields) throws Exception {
        var sorted = new TreeMap<>(fields);
        String data = sorted.entrySet().stream().map(e -> e.getKey() + "=" + e.getValue())
                .collect(Collectors.joining("\n"));
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("WebAppData".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] key = mac.doFinal(TOKEN.getBytes(StandardCharsets.UTF_8));
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        sorted.put("hash", HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8))));
        return sorted.entrySet().stream().map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.UTF_8)
                + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8)).collect(Collectors.joining("&"));
    }

    private static Map<String, String> fields(Instant time) {
        return Map.of("user", "{\"id\":9123456789,\"first_name\":\"Лира\",\"last_name\":\"Тест\"}",
                "auth_date", Long.toString(time.getEpochSecond()), "query_id", "test",
                "signature", "signed-field");
    }

    @Test
    void acceptsValidSignedDataAndPreservesLongTelegramId() throws Exception {
        var identity = verifier.verify(signed(fields(NOW)));
        assertEquals(9123456789L, identity.id());
        assertEquals("Лира Тест", identity.displayName());
        assertTrue(verifier.isFresh(identity));
    }

    @Test
    void rejectsTamperingDuplicateFieldsAndInvalidHash() throws Exception {
        String signed = signed(fields(NOW));
        assertThrows(IllegalArgumentException.class, () -> verifier.verify(signed.replace("9123456789", "9123456790")));
        assertThrows(IllegalArgumentException.class, () -> verifier.verify(signed + "&auth_date=0"));
        assertThrows(IllegalArgumentException.class, () -> verifier.verify(signed.replace("signed-field", "changed")));
        assertThrows(IllegalArgumentException.class, () -> verifier.verify("hash=invalid&user=anything"));
    }

    @Test
    void staleIdentityCannotStartNewSessionAndFutureTimeIsRejected() throws Exception {
        assertFalse(verifier.isFresh(verifier.verify(signed(fields(NOW.minusSeconds(301))))));
        assertThrows(IllegalArgumentException.class, () -> verifier.verify(signed(fields(NOW.plusSeconds(31)))));
    }

    @Test
    void missingOrInvalidIdAndUnconfiguredTokenAreRejected() throws Exception {
        assertThrows(IllegalArgumentException.class, () -> verifier.verify(signed(Map.of(
                "auth_date", Long.toString(NOW.getEpochSecond()), "user", "{\"id\":0}"))));
        var disabled = new TelegramInitDataVerifier(new ObjectMapper(), "", Clock.fixed(NOW, ZoneOffset.UTC));
        assertFalse(disabled.isConfigured());
        assertThrows(IllegalArgumentException.class, () -> disabled.verify(signed(fields(NOW))));
    }
}
