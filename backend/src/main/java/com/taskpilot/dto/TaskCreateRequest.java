package com.taskpilot.dto;

import com.taskpilot.model.TaskPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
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
    @Size(max = 255)
    private String title;

    @Size(max = 10000)
    private String description;

    private TaskPriority priority = TaskPriority.MEDIUM;
    private Long assigneeId;
    private LocalDate dueDate;

    @Size(max = 20, message = "at most 20 labels")
    private Set<@Size(max = 40, message = "labels can be at most 40 characters") String> labels = new HashSet<>();
}
