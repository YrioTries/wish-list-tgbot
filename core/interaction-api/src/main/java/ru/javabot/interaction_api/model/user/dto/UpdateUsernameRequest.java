package ru.javabot.interaction_api.model.user.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateUsernameRequest {
    private @NotBlank String username;
}
