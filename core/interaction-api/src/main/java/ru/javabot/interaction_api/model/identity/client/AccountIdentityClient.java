package ru.javabot.interaction_api.model.identity.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import ru.javabot.interaction_api.model.identity.dto.TelegramUserRequest;
import ru.javabot.interaction_api.model.user.dto.UserDto;

@FeignClient(name = "user-service", contextId = "accountIdentityClient")
public interface AccountIdentityClient {
    @PostMapping("/internal/identities/telegram")
    UserDto resolveTelegram(@RequestHeader("X-Wishly-Bot-Key") String key,
                            @RequestBody TelegramUserRequest request);
}
