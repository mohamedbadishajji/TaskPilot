package com.taskpilot.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class BoardCreateRequest {
    @NotBlank
    private String name;
}