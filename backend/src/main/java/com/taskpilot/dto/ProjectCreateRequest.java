package com.taskpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProjectCreateRequest {
    @NotBlank
    @Size(min = 2, max = 10)
    @Pattern(regexp = "^[A-Za-z0-9]+$", message = "may only contain letters and digits")
    private String key;

    @NotBlank
    @Size(max = 150)
    private String name;

    @Size(max = 5000)
    private String description;
}
