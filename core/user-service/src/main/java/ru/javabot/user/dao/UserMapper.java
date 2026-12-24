package ru.javabot.user.dao;

import org.mapstruct.InjectionStrategy;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import ru.javabot.interaction_api.model.user.dto.CreateUserRequest;
import ru.javabot.interaction_api.model.user.dto.UserDto;

@Mapper(
        componentModel = "spring",
        injectionStrategy = InjectionStrategy.CONSTRUCTOR
)
public interface UserMapper {

    UserDto toDto(UserDao userDao);

    @Mapping(target = "id", ignore = true)
    UserDao toDao(CreateUserRequest request);
}