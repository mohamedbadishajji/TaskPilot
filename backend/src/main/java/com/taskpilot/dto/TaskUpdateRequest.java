package com.taskpilot.dto;

import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.TaskStatus;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.Set;

// Every field is optional here (unlike TaskCreateRequest): PATCH only touches fields that are
// actually sent, so moving a task's status doesn't require resending everything.
// Fields that are sent are still validated.
@Data
public class TaskUpdateRequest {
    @Size(max = 255)
    @Pattern(regexp = "(?s).*\\S.*", message = "must not be blank")
    private String title;

    @Size(max = 10000)
    private String description;

    private TaskStatus status;
    private TaskPriority priority;
    private Long assigneeId;
    private Long boardId;
    private LocalDate dueDate;

    @Size(max = 20, message = "at most 20 labels")
    private Set<@Size(max = 40, message = "labels can be at most 40 characters") String> labels;

    // A plain null means "don't change", so clearing a field needs an explicit flag.
    private Boolean clearAssignee;
    private Boolean clearDueDate;

    // The version the client last saw. If it's stale, the update is refused with 409
    // instead of silently overwriting someone else's change. Optional.
    private Long version;
}
