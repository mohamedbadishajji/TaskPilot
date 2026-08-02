package com.taskpilot.dto;

import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.TaskStatus;
import lombok.Data;

import java.time.LocalDate;
import java.util.Set;

// Every field is optional here (unlike TaskCreateRequest) — PATCH only touches
// fields that are actually sent, so moving a task's status doesn't require resending everything.
@Data
public class TaskUpdateRequest {
    private String title;
    private String description;
    private TaskStatus status;
    private TaskPriority priority;
    private Long assigneeId;
    private Long boardId;
    private LocalDate dueDate;
    private Set<String> labels;
}