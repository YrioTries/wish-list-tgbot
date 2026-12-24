package ru.javabot.user.controller;

import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import ru.javabot.interaction_api.model.identity.dto.AccountProvider;
import ru.javabot.interaction_api.model.identity.dto.TelegramUserRequest;
import ru.javabot.interaction_api.model.user.dto.UserDto;
import ru.javabot.user.service.AccountIdentityService;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/internal/identities")
public class AccountIdentityController {
    private final AccountIdentityService identities;
    private final byte[] key;

    public AccountIdentityController(AccountIdentityService identities,
                                     @Value("${WISHLY_BOT_KEY}") String key) {
        if (key.isBlank()) {
            throw new IllegalArgumentException("WISHLY_BOT_KEY is required");
        }
        this.identities = identities;
        this.key = key.getBytes(StandardCharsets.UTF_8);
    }

    @PostMapping("/telegram")
    public UserDto resolveTelegram(@RequestHeader(value = "X-Wishly-Bot-Key", defaultValue = "") String supplied,
                                   @Valid @RequestBody TelegramUserRequest request) {
        if (!MessageDigest.isEqual(key, supplied.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        return identities.getOrCreateUser(AccountProvider.TELEGRAM,
                request.telegramUserId().toString(), request.displayName());
    }
}
