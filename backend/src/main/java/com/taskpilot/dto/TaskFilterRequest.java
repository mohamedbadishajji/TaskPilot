package com.taskpilot.dto;

import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.TaskStatus;
import lombok.Data;

// Every field optional/nullable: null means "don't filter on this".
@Data
public class TaskFilterRequest {
    private Long projectId;
    private TaskStatus status;
    private TaskPriority priority;
    private Long assigneeId;
    private String label;
    private String search;
}