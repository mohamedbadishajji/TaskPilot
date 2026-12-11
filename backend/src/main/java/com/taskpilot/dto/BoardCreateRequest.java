package com.taskpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class BoardCreateRequest {
    @NotBlank
    @Size(max = 150)
    private String name;
}
