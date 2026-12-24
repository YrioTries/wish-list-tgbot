package ru.javabot.user.controller;

import ru.javabot.interaction_api.model.user.dto.*;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import ru.javabot.user.service.UserService;

@RestController
@RequiredArgsConstructor
@RequestMapping("/users")
public class UserController {
    private final UserService userService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto createUser(@Valid @RequestBody CreateUserRequest request) {
        return userService.createUser(request);
    }

    @GetMapping("/{userId}")
    public UserDto findUserById(@PathVariable("userId") Long userId) {
        return userService.findUserById(userId);
    }

    @GetMapping
    public UserDto findUserByUsername(@RequestParam("username") String username) {
        return userService.findUserByUsername(username);
    }

    @PatchMapping("/{userId}/username")
    public UserDto updateUsername(@PathVariable("userId") Long userId, @Valid @RequestBody UpdateUsernameRequest request) {
        return userService.updateUsername(userId, request);
    }

    @PatchMapping("/{userId}/display-name")
    public UserDto updateDisplayName(@PathVariable("userId") Long userId, @Valid @RequestBody UpdateDisplayNameRequest request) {
        return userService.updateDisplayName(userId, request);
    }
}
