package ru.javabot.user.service;

import ru.javabot.interaction_api.model.user.dto.*;

public interface UserService {
    UserDto createUser(CreateUserRequest request);

    UserDto findUserById(Long userId);

    UserDto findUserByUsername(String username);

    UserDto updateUsername(Long userId, UpdateUsernameRequest request);

    UserDto updateDisplayName(Long userId, UpdateDisplayNameRequest request);
}
