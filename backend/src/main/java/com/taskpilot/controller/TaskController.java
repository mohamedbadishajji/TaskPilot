package com.taskpilot.controller;

import com.taskpilot.dto.TaskCreateRequest;
import com.taskpilot.dto.TaskFilterRequest;
import com.taskpilot.dto.TaskResponse;
import com.taskpilot.dto.TaskUpdateRequest;
import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.TaskStatus;
import com.taskpilot.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    @PostMapping
    public ResponseEntity<TaskResponse> create(@Valid @RequestBody TaskCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(taskService.createTask(request));
    }

    // All filters are optional: GET /api/tasks?projectId=1&status=IN_PROGRESS&assigneeId=3&page=0&size=200
    // Only tasks from the caller's own projects are ever returned. The body is one page of tasks;
    // the X-Total-Count header carries the total across all pages.
    @GetMapping
    public ResponseEntity<List<TaskResponse>> filter(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) TaskPriority priority,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam(required = false) String label,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + TaskService.DEFAULT_PAGE_SIZE) int size) {

        TaskFilterRequest filter = new TaskFilterRequest();
        filter.setProjectId(projectId);
        filter.setStatus(status);
        filter.setPriority(priority);
        filter.setAssigneeId(assigneeId);
        filter.setLabel(label);
        filter.setSearch(search);

        Page<TaskResponse> result = taskService.filterTasks(filter, page, size);
        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(result.getTotalElements()))
                .body(result.getContent());
    }

    @GetMapping("/{id}")
    public ResponseEntity<TaskResponse> get(@PathVariable Long id) {
        return ResponseEntity.ok(taskService.getTask(id));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<TaskResponse> update(@PathVariable Long id, @Valid @RequestBody TaskUpdateRequest request) {
        return ResponseEntity.ok(taskService.updateTask(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        taskService.deleteTask(id);
        return ResponseEntity.noContent().build();
    }
}
