package ru.javabot.interaction_api.model.user.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;
import ru.javabot.interaction_api.model.user.dto.*;

@FeignClient(
        name = "user-service",
        path = "/users"
)
public interface UserClient {

    @PostMapping
    UserDto createUser(@RequestBody CreateUserRequest request);

    @GetMapping("/{userId}")
    UserDto findUserById(@PathVariable("userId") Long userId);

    @GetMapping
    UserDto findUserByUsername(@RequestParam("username") String username);

    @PatchMapping("/{userId}/username")
    UserDto updateUsername(@PathVariable("userId") Long userId, @RequestBody UpdateUsernameRequest request);

    @PatchMapping("/{userId}/display-name")
    UserDto updateDisplayName(@PathVariable("userId") Long userId, @RequestBody UpdateDisplayNameRequest request);
}
