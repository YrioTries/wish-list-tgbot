package ru.javabot.interaction_api.model.identity.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record TelegramUserRequest(
        @NotNull @Positive Long telegramUserId,
        @Size(max = 100) String displayName
) {
}
