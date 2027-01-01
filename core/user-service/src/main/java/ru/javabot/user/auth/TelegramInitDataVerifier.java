package ru.javabot.user.auth;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * Криптографическая проверка подлинности initData Telegram Mini App.
 * Spring Security использует этот компонент внутри TelegramAuthenticationProvider.
 * Здесь нет регистрации пользователя и управления сессией.
 */
@Component
public class TelegramInitDataVerifier {
    // Срок действия initData для начала НОВОЙ авторизации.
    public static final Duration MAX_AGE = Duration.ofMinutes(5);
    // Допустимое расхождение времени с Telegram.
    private static final Duration FUTURE_TOLERANCE = Duration.ofSeconds(30);
    private final ObjectMapper json;
    private final byte[] secret;
    private final Clock clock;

    // Spring передаёт ObjectMapper и секретный токен бота из окружения.
    @Autowired
    public TelegramInitDataVerifier(ObjectMapper json, @Value("${TELEGRAM_BOT_TOKEN:}") String token) {
        this(json, token, Clock.systemUTC());
    }

    // Второй конструктор позволяет подставить фиксированные часы в тестах.
    TelegramInitDataVerifier(ObjectMapper json, String token, Clock clock) {
        this.json = json;
        // Первое вычисление HMAC: получаем секретный ключ из токена бота.
        this.secret = token.isBlank() ? null : hmac("WebAppData".getBytes(StandardCharsets.UTF_8), token);
        this.clock = clock;
    }

    public boolean isConfigured() {
        return secret != null;
    }

    public TelegramIdentity verify(String initData) {
        if (!isConfigured() || initData == null || initData.isBlank() || initData.length() > 16_384)
            throw invalid();
        try {
            // TreeMap сортирует параметры по ключу, как требует алгоритм Telegram.
            Map<String, String> fields = new TreeMap<>();
            for (String part : initData.split("&", -1)) {
                int eq = part.indexOf('=');
                if (eq <= 0) throw invalid();
                String key = URLDecoder.decode(part.substring(0, eq), StandardCharsets.UTF_8);
                String value = URLDecoder.decode(part.substring(eq + 1), StandardCharsets.UTF_8);
                // Отклоняем неоднозначные ключи, дубли и переносы строк.
                if (!key.matches("[a-zA-Z0-9_]+") || value.indexOf('\n') >= 0
                        || value.indexOf('\r') >= 0 || fields.putIfAbsent(key, value) != null)
                    throw invalid();
            }
            // Извлекаем полученную контрольную сумму, исключая её из проверочной строки.
            String hash = fields.remove("hash");
            if (hash == null || !hash.matches("[0-9a-fA-F]{64}")) throw invalid();
            // HMAC покрывает все остальные подписанные поля, включая signature (если передано).
            String check = fields.entrySet().stream()
                    .map(e -> e.getKey() + "=" + e.getValue())
                    .collect(Collectors.joining("\n"));
            // Второй HMAC: вычисляем контрольную сумму упорядоченных полей.
            // Сравнение массивов байтов снижает риск атак по времени выполнения.
            if (!MessageDigest.isEqual(HexFormat.of().parseHex(hash), hmac(secret, check)))
                throw invalid();

            // auth_date — Unix timestamp в секундах. Слишком далёкое будущее недопустимо.
            Instant issued = Instant.ofEpochSecond(Long.parseLong(fields.getOrDefault("auth_date", "")));
            if (issued.isAfter(clock.instant().plus(FUTURE_TOLERANCE))) throw invalid();
            // Только после проверки подписи читаем идентичность пользователя из JSON.
            JsonNode user = json.readTree(fields.getOrDefault("user", ""));
            JsonNode id = user == null ? null : user.get("id");
            if (id == null || !id.isIntegralNumber() || !id.canConvertToLong() || id.longValue() <= 0)
                throw invalid();
            String first = user.path("first_name").asText("");
            String last = user.path("last_name").asText("");
            return new TelegramIdentity(id.longValue(), (first + " " + last).strip(), issued);
        } catch (Exception ex) {
            // Не раскрываем initData, токен и внутренние сведения об ошибке.
            throw invalid();
        }
    }

    /** Проверка возраста данных отдельно от проверки их подлинности. */
    public boolean isFresh(TelegramIdentity identity) {
        Instant now = clock.instant();
        return !identity.issuedAt().isBefore(now.minus(MAX_AGE))
                && !identity.issuedAt().isAfter(now.plus(FUTURE_TOLERANCE));
    }

    private static IllegalArgumentException invalid() {
        return new IllegalArgumentException("Invalid Telegram authorization");
    }

    /** HMAC-SHA256: вычисляет код аутентификации UTF-8 сообщения с секретным ключом. */
    private static byte[] hmac(byte[] key, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("HMAC unavailable", ex);
        }
    }
}
