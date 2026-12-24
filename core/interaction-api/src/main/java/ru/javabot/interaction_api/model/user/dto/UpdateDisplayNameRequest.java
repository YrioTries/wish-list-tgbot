package ru.javabot.interaction_api.model.user.dto;

import jakarta.validation.constraints.*;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateDisplayNameRequest {
    private @NotBlank @Size(max = 100) String displayName;
}
