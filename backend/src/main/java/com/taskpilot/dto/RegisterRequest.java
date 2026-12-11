package com.taskpilot.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class RegisterRequest {
    @NotBlank
    @Size(min = 3, max = 50)
    @Pattern(regexp = "^[A-Za-z0-9_.-]+$", message = "may only contain letters, digits, '.', '_' and '-'")
    private String username;

    @NotBlank
    @Email
    @Size(max = 255)
    private String email;

    // BCrypt only uses the first 72 bytes, so a longer limit would give a false sense of strength.
    @NotBlank
    @Size(min = 8, max = 72)
    private String password;

    @NotBlank
    @Size(max = 150)
    private String fullName;
}
