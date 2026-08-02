package com.taskpilot.service;

import com.taskpilot.dto.MemberStatsResponse;
import com.taskpilot.dto.ProjectStatsResponse;
import com.taskpilot.dto.UserResponse;
import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.Task;
import com.taskpilot.model.TaskPriority;
import com.taskpilot.model.TaskStatus;
import com.taskpilot.model.User;
import com.taskpilot.repository.ProjectMemberRepository;
import com.taskpilot.repository.TaskRepository;
import com.taskpilot.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StatsService {

    private final TaskRepository taskRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ProjectService projectService;
    private final CurrentUserProvider currentUserProvider;

    public ProjectStatsResponse getProjectStats(Long projectId) {
        User current = currentUserProvider.getCurrentUser();
        projectService.requireOwner(projectId, current.getId());

        List<Task> tasks = taskRepository.findByProjectId(projectId);
        List<ProjectMember> members = projectMemberRepository.findByProjectId(projectId);

        Map<TaskStatus, Long> byStatus = tasks.stream()
                .collect(Collectors.groupingBy(Task::getStatus, Collectors.counting()));
        Map<TaskPriority, Long> byPriority = tasks.stream()
                .collect(Collectors.groupingBy(Task::getPriority, Collectors.counting()));

        List<MemberStatsResponse> memberStats = members.stream().map(pm -> {
            List<Task> assigned = tasks.stream()
                    .filter(t -> t.getAssignee() != null && t.getAssignee().getId().equals(pm.getUser().getId()))
                    .toList();

            long done = assigned.stream().filter(t -> t.getStatus() == TaskStatus.DONE).count();
            long inProgress = assigned.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count();
            long inReview = assigned.stream().filter(t -> t.getStatus() == TaskStatus.IN_REVIEW).count();
            long todo = assigned.stream().filter(t -> t.getStatus() == TaskStatus.TODO).count();
            double completion = assigned.isEmpty() ? 0.0 : Math.round(done * 1000.0 / assigned.size()) / 10.0;

            return MemberStatsResponse.builder()
                    .user(UserResponse.from(pm.getUser()))
                    .role(pm.getRole())
                    .assignedCount(assigned.size())
                    .todoCount(todo)
                    .inProgressCount(inProgress)
                    .inReviewCount(inReview)
                    .doneCount(done)
                    .completionRate(completion)
                    .build();
        }).toList();

        return ProjectStatsResponse.builder()
                .totalTasks(tasks.size())
                .todoCount(byStatus.getOrDefault(TaskStatus.TODO, 0L))
                .inProgressCount(byStatus.getOrDefault(TaskStatus.IN_PROGRESS, 0L))
                .inReviewCount(byStatus.getOrDefault(TaskStatus.IN_REVIEW, 0L))
                .doneCount(byStatus.getOrDefault(TaskStatus.DONE, 0L))
                .lowCount(byPriority.getOrDefault(TaskPriority.LOW, 0L))
                .mediumCount(byPriority.getOrDefault(TaskPriority.MEDIUM, 0L))
                .highCount(byPriority.getOrDefault(TaskPriority.HIGH, 0L))
                .urgentCount(byPriority.getOrDefault(TaskPriority.URGENT, 0L))
                .members(memberStats)
                .build();
    }
}
