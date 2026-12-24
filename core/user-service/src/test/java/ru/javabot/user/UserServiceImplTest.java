package ru.javabot.user;

import org.junit.jupiter.api.Test;
import org.mapstruct.factory.Mappers;
import ru.javabot.interaction_api.exeption.*;
import ru.javabot.interaction_api.model.user.dto.*;
import ru.javabot.user.dao.UserDao;
import ru.javabot.user.dao.UserMapper;
import ru.javabot.user.repository.UserRepository;
import ru.javabot.user.service.UserServiceImpl;

import java.lang.reflect.Proxy;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;

class UserServiceImplTest {
    private final Map<Long, UserDao> users = new HashMap<>();

    // In-memory substitute for the repository methods used by the profile service.
    private final UserRepository repository = (UserRepository) Proxy.newProxyInstance(
            UserRepository.class.getClassLoader(), new Class<?>[]{UserRepository.class},
            (proxy, method, args) -> switch (method.getName()) {
                case "save" -> {
                    UserDao user = (UserDao) args[0];
                    if (user.getId() == null) user.setId(users.size() + 1L);
                    users.put(user.getId(), user);
                    yield user;
                }
                case "findById" -> Optional.ofNullable(users.get(args[0]));
                case "findByUsername" -> users.values().stream()
                        .filter(u -> args[0].equals(u.getUsername())).findFirst();
                case "existsByUsername", "existsByUsernameAndIdNot" -> users.values().stream()
                        .anyMatch(u -> args[0].equals(u.getUsername())
                                && (args.length == 1 || !args[1].equals(u.getId())));
                default -> throw new AssertionError(method);
            });
    private final UserMapper userMapper = Mappers.getMapper(UserMapper.class);
    private final UserServiceImpl service = new UserServiceImpl(repository, userMapper);

    private UserDto create(String name) {
        return service.createUser(new CreateUserRequest(name, "Анна"));
    }

    @Test
    void allowsMissingUsernameAndRepeatedDisplayName() {
        UserDto first = create(null);
        assertNull(first.getUsername());
        assertNotEquals(first.getId(), create(null).getId());
    }

    @Test
    void normalizesOnCreateAndLookup() {
        assertEquals("anna", create(" @Anna ").getUsername());
        assertEquals(1L, service.findUserByUsername("@ANNA").getId());
    }

    @Test
    void duplicateUsernameIsConflict() {
        create("anna");
        assertThrows(ConflictException.class, () -> create("Anna"));
        assertEquals(1, users.size());
    }

    @Test
    void missingProfileIsNotFound() {
        assertThrows(NotFoundException.class, () -> service.findUserById(99L));
        assertThrows(NotFoundException.class, () -> service.findUserByUsername("abc"));
    }

    @Test
    void renamePreservesDisplayName() {
        create(null);
        service.updateUsername(1L, new UpdateUsernameRequest("@Test"));
        assertEquals("test", service.findUserById(1L).getUsername());
        assertEquals("Анна", service.findUserById(1L).getDisplayName());
    }

    @Test
    void ownUsernameIsAllowed() {
        create("anna");
        assertEquals("anna", service.updateUsername(1L, new UpdateUsernameRequest("ANNA")).getUsername());
    }

    @Test
    void conflictPreservesBothUsers() {
        create("anna");
        create("maria");
        assertThrows(ConflictException.class, () -> service.updateUsername(2L, new UpdateUsernameRequest("Anna")));
        assertEquals("anna", service.findUserById(1L).getUsername());
        assertEquals("maria", service.findUserById(2L).getUsername());
    }

    @Test
    void displayNamePreservesUsername() {
        create("anna");
        UserDto result = service.updateDisplayName(1L, new UpdateDisplayNameRequest(" Анна П. "));
        assertEquals("Анна П.", result.getDisplayName());
        assertEquals("anna", result.getUsername());
    }

    @Test
    void rejectsInvalidUsername() {
        for (String invalid : List.of("@", "a", "a b", "a".repeat(51), "@@abc")) {
            assertThrows(BadRequestException.class, () -> create(invalid));
        }
    }

    @Test
    void rejectsBlankDisplayName() {
        create("anna");
        assertThrows(BadRequestException.class, () -> service.updateDisplayName(1L, new UpdateDisplayNameRequest(" ")));
    }

    @Test
    void missingUserCannotBeUpdated() {
        assertThrows(NotFoundException.class, () -> service.updateUsername(9L, new UpdateUsernameRequest("anna")));
    }

    @Test
    void mapperCopiesProfileFieldsAndLeavesIdForDatabase() {
        UserDao user = userMapper.toDao(new CreateUserRequest("anna", "Анна"));
        assertNull(user.getId());
        assertEquals("anna", user.getUsername());
        assertEquals("Анна", user.getDisplayName());

        user.setId(42L);
        UserDto dto = userMapper.toDto(user);
        assertEquals(42L, dto.getId());
        assertEquals("anna", dto.getUsername());
        assertEquals("Анна", dto.getDisplayName());
    }
}
