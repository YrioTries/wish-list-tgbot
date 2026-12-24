package ru.javabot.user.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import ru.javabot.interaction_api.exeption.BadRequestException;
import ru.javabot.interaction_api.exeption.ConflictException;
import ru.javabot.interaction_api.exeption.NotFoundException;
import ru.javabot.interaction_api.model.user.dto.*;
import ru.javabot.user.dao.UserDao;
import ru.javabot.user.dao.UserMapper;
import ru.javabot.user.repository.UserRepository;

import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {
    private static final Pattern USERNAME = Pattern.compile("[a-zA-Z0-9_]{3,50}");
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    @Override
    @Transactional
    public UserDto createUser(CreateUserRequest request) {
        String username = request.getUsername() == null
                ? null
                : normalize(request.getUsername());

        if (username != null && userRepository.existsByUsername(username)) {
            throw taken(username);
        }

        UserDao user = userMapper.toDao(request);
        user.setUsername(username);

        if (request.getDisplayName() != null) {
            user.setDisplayName(displayName(request.getDisplayName()));
        }

        return userMapper.toDto(userRepository.save(user));
    }

    @Override
    public UserDto findUserById(Long userId) {
        return userMapper.toDto(requireUser(userId));
    }

    @Override
    public UserDto findUserByUsername(String username) {
        String normalized = normalize(username);
        return userMapper.toDto(userRepository.findByUsername(normalized)
                .orElseThrow(() -> new NotFoundException("Пользователь @" + normalized + " не найден")));
    }

    @Override
    @Transactional
    public UserDto updateUsername(Long userId, UpdateUsernameRequest request) {
        UserDao user = requireUser(userId);
        String username = normalize(request.getUsername());
        if (username.equals(user.getUsername())) {
            return userMapper.toDto(user);
        }
        if (userRepository.existsByUsernameAndIdNot(username, userId)) {
            throw taken(username);
        }
        user.setUsername(username);
        return userMapper.toDto(userRepository.save(user));
    }

    @Override
    @Transactional
    public UserDto updateDisplayName(Long userId, UpdateDisplayNameRequest request) {
        UserDao user = requireUser(userId);
        user.setDisplayName(displayName(request.getDisplayName()));
        return userMapper.toDto(userRepository.save(user));
    }

    private UserDao requireUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Пользователь с ID " + id + " не найден"));
    }

    private String normalize(String value) {
        String name = value == null ? "" : value.strip();
        if (name.startsWith("@")) {
            name = name.substring(1);
        }
        if (!USERNAME.matcher(name).matches()) {
            throw new BadRequestException("Username должен содержать от 3 до 50 латинских букв, цифр или знаков _");
        }
        return name.toLowerCase(Locale.ROOT);
    }

    private String displayName(String value) {
        if (value == null || value.isBlank() || value.length() > 100) {
            throw new BadRequestException("Отображаемое имя должно содержать от 1 до 100 символов");
        }
        return value.strip();
    }

    private ConflictException taken(String name) {
        return new ConflictException("Имя @" + name + " уже занято");
    }
}
