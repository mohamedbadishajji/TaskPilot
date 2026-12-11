package com.taskpilot.service;

import com.taskpilot.dto.TaskCreateRequest;
import com.taskpilot.dto.TaskFilterRequest;
import com.taskpilot.dto.TaskResponse;
import com.taskpilot.dto.TaskUpdateRequest;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.exception.ConflictException;
import com.taskpilot.exception.ForbiddenException;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Board;
import com.taskpilot.model.Project;
import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.ProjectRole;
import com.taskpilot.model.Task;
import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.User;
import com.taskpilot.repository.ProjectMemberRepository;
import com.taskpilot.repository.TaskRepository;
import com.taskpilot.repository.UserRepository;
import com.taskpilot.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@Transactional(readOnly = true) // default for reads; writes are marked @Transactional
@RequiredArgsConstructor
public class TaskService {

    public static final int DEFAULT_PAGE_SIZE = 200;
    public static final int MAX_PAGE_SIZE = 500;

    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectService projectService;
    private final BoardService boardService;
    private final CurrentUserProvider currentUserProvider;

    @Transactional
    public TaskResponse createTask(TaskCreateRequest request) {
        Project project = projectService.requireMember(request.getProjectId()).getProject();
        User reporter = currentUserProvider.getCurrentUser(); // whoever creates it is the reporter

        Board board = request.getBoardId() != null
                ? boardService.findBoardInProject(request.getBoardId(), project.getId())
                : null;
        User assignee = request.getAssigneeId() != null
                ? findAssigneeInProject(request.getAssigneeId(), project.getId())
                : null;

        Task task = Task.builder()
                .project(project)
                .board(board)
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .priority(request.getPriority() != null ? request.getPriority() : TaskPriority.MEDIUM)
                .assignee(assignee)
                .reporter(reporter)
                .dueDate(request.getDueDate())
                .labels(cleanLabels(request.getLabels()))
                .build();

        return TaskResponse.from(taskRepository.save(task));
    }

    // GET /api/tasks?projectId=...&status=...: only ever returns tasks from projects the caller belongs to.
    public Page<TaskResponse> filterTasks(TaskFilterRequest filter, int page, int size) {
        List<Long> visibleProjectIds;
        if (filter.getProjectId() != null) {
            projectService.requireMember(filter.getProjectId());
            visibleProjectIds = List.of(filter.getProjectId());
        } else {
            User current = currentUserProvider.getCurrentUser();
            visibleProjectIds = projectMemberRepository.findProjectIdsByUserId(current.getId());
        }

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE),
                Sort.by(Sort.Direction.ASC, "createdAt").and(Sort.by("id")));

        if (visibleProjectIds.isEmpty()) {
            return Page.empty(pageable);
        }
        return taskRepository.findAll(TaskSpecification.withFilters(filter, visibleProjectIds), pageable)
                .map(TaskResponse::from);
    }

    public TaskResponse getTask(Long id) {
        return TaskResponse.from(findAccessibleTask(id));
    }

    // PATCH: only fields that are sent are changed, so moving a task's status doesn't require resending everything.
    @Transactional
    public TaskResponse updateTask(Long id, TaskUpdateRequest request) {
        Task task = findAccessibleTask(id);
        Long projectId = task.getProject().getId();

        // Optimistic locking: if the client says which version it edited, refuse to overwrite newer changes.
        if (request.getVersion() != null && !request.getVersion().equals(task.getVersion())) {
            throw new ConflictException("This task was changed by someone else. Reload it and try again.");
        }

        if (request.getTitle() != null) task.setTitle(request.getTitle().trim());
        if (request.getDescription() != null) task.setDescription(request.getDescription());
        if (request.getStatus() != null) task.moveTo(request.getStatus());
        if (request.getPriority() != null) task.setPriority(request.getPriority());
        if (Boolean.TRUE.equals(request.getClearDueDate())) {
            task.setDueDate(null);
        } else if (request.getDueDate() != null) {
            task.setDueDate(request.getDueDate());
        }
        if (request.getLabels() != null) task.setLabels(cleanLabels(request.getLabels()));
        if (request.getBoardId() != null) task.setBoard(boardService.findBoardInProject(request.getBoardId(), projectId));
        if (Boolean.TRUE.equals(request.getClearAssignee())) {
            task.setAssignee(null);
        } else if (request.getAssigneeId() != null) {
            task.setAssignee(findAssigneeInProject(request.getAssigneeId(), projectId));
        }

        return TaskResponse.from(taskRepository.saveAndFlush(task));
    }

    // Deleting is limited to the task's reporter and the project's owners.
    @Transactional
    public void deleteTask(Long id) {
        Task task = findTaskOrThrow(id);
        ProjectMember caller = projectService.requireMember(task.getProject().getId());
        boolean isReporter = task.getReporter().getId().equals(caller.getUser().getId());
        if (!isReporter && caller.getRole() != ProjectRole.OWNER) {
            throw new ForbiddenException("Only the task's reporter or a project owner can delete it");
        }
        taskRepository.delete(task);
    }

    private Task findTaskOrThrow(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found: " + id));
    }

    private Task findAccessibleTask(Long id) {
        Task task = findTaskOrThrow(id);
        projectService.requireMember(task.getProject().getId());
        return task;
    }

    private User findAssigneeInProject(Long userId, Long projectId) {
        User assignee = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Assignee not found: " + userId));
        if (!projectService.isMember(projectId, userId)) {
            throw new BadRequestException("The assignee must be a member of this project");
        }
        return assignee;
    }

    private static Set<String> cleanLabels(Set<String> labels) {
        Set<String> cleaned = new HashSet<>();
        if (labels == null) return cleaned;
        for (String label : labels) {
            if (label != null && !label.isBlank()) cleaned.add(label.trim());
        }
        return cleaned;
    }
}
