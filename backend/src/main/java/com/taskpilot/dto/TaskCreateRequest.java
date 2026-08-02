package com.taskpilot.dto;

import com.taskpilot.model.TaskPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Data
public class TaskCreateRequest {
    @NotNull
    private Long projectId;

    private Long boardId;

    @NotBlank
    private String title;

    private String description;

    private TaskPriority priority = TaskPriority.MEDIUM;

    private Long assigneeId;

    private LocalDate dueDate;

    private Set<String> labels = new HashSet<>();
}