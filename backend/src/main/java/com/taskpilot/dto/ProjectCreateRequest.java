package com.taskpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProjectCreateRequest {
    @NotBlank
    @Size(min = 2, max = 10)
    private String key;

    @NotBlank
    @Size(max = 150)
    private String name;

    private String description;
}