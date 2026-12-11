package com.taskpilot.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class NoteCreateRequest {
    @NotBlank
    @Size(max = 5000)
    private String content;
}
