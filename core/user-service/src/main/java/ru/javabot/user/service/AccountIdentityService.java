package ru.javabot.user.service;

import ru.javabot.interaction_api.model.identity.dto.AccountProvider;
import ru.javabot.interaction_api.model.user.dto.UserDto;

public interface AccountIdentityService {

    UserDto findByIdentity(
            AccountProvider provider,
            String externalId
    );

    UserDto getOrCreateUser(
            AccountProvider provider,
            String externalId,
            String displayName
    );
}
