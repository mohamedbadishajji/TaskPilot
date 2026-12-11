package com.taskpilot.dto;

import com.taskpilot.model.Task;
import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.TaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponse {
    private Long id;
    private Long projectId;
    private Long boardId;
    private String title;
    private String description;
    private TaskStatus status;
    private TaskPriority priority;
    private UserResponse assignee;
    private UserResponse reporter;
    private LocalDate dueDate;
    private Set<String> labels;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long version; // send back on PATCH to detect conflicting edits
    private LocalDateTime completedAt; // when it reached DONE; null otherwise

    public static TaskResponse from(Task t) {
        return TaskResponse.builder()
                .id(t.getId())
                .projectId(t.getProject().getId())
                .boardId(t.getBoard() != null ? t.getBoard().getId() : null)
                .title(t.getTitle())
                .description(t.getDescription())
                .status(t.getStatus())
                .priority(t.getPriority())
                .assignee(t.getAssignee() != null ? UserResponse.from(t.getAssignee()) : null)
                .reporter(UserResponse.from(t.getReporter()))
                .dueDate(t.getDueDate())
                .labels(t.getLabels())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .version(t.getVersion())
                .completedAt(t.getCompletedAt())
                .build();
    }
}