package ru.javabot.user.auth;

import java.time.Instant;

/** Подтверждённые внешние данные Telegram, ещё не внутренний аккаунт Wishly. */
public record TelegramIdentity(long id, String displayName, Instant issuedAt) {
    public TelegramIdentity {
        if (id <= 0 || issuedAt == null) {
            throw new IllegalArgumentException("Invalid Telegram identity");
        }
        // Имя ограничено 100 единицами UTF-16; не разрываем суррогатную пару эмодзи.
        displayName = displayName == null ? "" : displayName.strip();
        if (displayName.isEmpty()) displayName = "Пользователь Telegram";
        if (displayName.length() > 100) {
            int end = Character.isHighSurrogate(displayName.charAt(99)) ? 99 : 100;
            displayName = displayName.substring(0, end);
        }
    }
}
