package com.taskpilot.service;

import com.taskpilot.dto.TaskCreateRequest;
import com.taskpilot.dto.TaskFilterRequest;
import com.taskpilot.dto.TaskResponse;
import com.taskpilot.dto.TaskUpdateRequest;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Board;
import com.taskpilot.model.Project;
import com.taskpilot.model.Task;
import com.taskpilot.model.User;
import com.taskpilot.repository.TaskRepository;
import com.taskpilot.repository.UserRepository;
import com.taskpilot.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectService projectService;
    private final BoardService boardService;
    private final CurrentUserProvider currentUserProvider;

    @Transactional
    public TaskResponse createTask(TaskCreateRequest request) {
        Project project = projectService.findProjectOrThrow(request.getProjectId());
        User reporter = currentUserProvider.getCurrentUser(); // whoever creates it is the reporter

        Board board = request.getBoardId() != null ? boardService.findBoardOrThrow(request.getBoardId()) : null;
        User assignee = request.getAssigneeId() != null
                ? userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found: " + request.getAssigneeId()))
                : null;

        Task task = Task.builder()
                .project(project)
                .board(board)
                .title(request.getTitle())
                .description(request.getDescription())
                .priority(request.getPriority())
                .assignee(assignee)
                .reporter(reporter)
                .dueDate(request.getDueDate())
                .labels(request.getLabels())
                .build();

        return TaskResponse.from(taskRepository.save(task));
    }

    // This is the "task filtering" feature: GET /api/tasks?status=...&assigneeId=...&search=...
    public List<TaskResponse> filterTasks(TaskFilterRequest filter) {
        return taskRepository.findAll(TaskSpecification.withFilters(filter)).stream()
                .map(TaskResponse::from)
                .toList();
    }

    public TaskResponse getTask(Long id) {
        return TaskResponse.from(findTaskOrThrow(id));
    }

    // This is the "status tracking" feature: PATCH with just {"status": "IN_PROGRESS"}
    // moves a task across the board without touching anything else.
    @Transactional
    public TaskResponse updateTask(Long id, TaskUpdateRequest request) {
        Task task = findTaskOrThrow(id);

        if (request.getTitle() != null) task.setTitle(request.getTitle());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getStatus() != null) task.setStatus(request.getStatus());
        if (request.getPriority() != null) task.setPriority(request.getPriority());
        if (request.getDueDate() != null) task.setDueDate(request.getDueDate());
        if (request.getLabels() != null) task.setLabels(request.getLabels());
        if (request.getBoardId() != null) task.setBoard(boardService.findBoardOrThrow(request.getBoardId()));
        if (request.getAssigneeId() != null) {
            User assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee not found: " + request.getAssigneeId()));
            task.setAssignee(assignee);
        }

        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional
    public void deleteTask(Long id) {
        if (!taskRepository.existsById(id)) {
            throw new ResourceNotFoundException("Task not found: " + id);
        }
        taskRepository.deleteById(id);
    }

    private Task findTaskOrThrow(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));
    }
}