package com.taskpilot.service;

import com.taskpilot.dto.ProjectCreateRequest;
import com.taskpilot.dto.ProjectResponse;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.exception.ForbiddenException;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Board;
import com.taskpilot.model.Project;
import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.ProjectRole;
import com.taskpilot.model.User;
import com.taskpilot.repository.BoardRepository;
import com.taskpilot.repository.ProjectMemberRepository;
import com.taskpilot.repository.ProjectRepository;
import com.taskpilot.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final BoardRepository boardRepository;
    private final CurrentUserProvider currentUserProvider;

    @Transactional
    public ProjectResponse createProject(ProjectCreateRequest request) {
        String key = request.getKey().toUpperCase();
        if (projectRepository.existsByKey(key)) {
            throw new BadRequestException("Project key already in use");
        }

        User owner = currentUserProvider.getCurrentUser();

        Project project = Project.builder()
                .key(key)
                .name(request.getName())
                .description(request.getDescription())
                .owner(owner)
                .build();
        project = projectRepository.save(project);

        ProjectMember membership = ProjectMember.builder()
                .project(project)
                .user(owner)
                .role(ProjectRole.OWNER)
                .build();
        projectMemberRepository.save(membership);

        Board defaultBoard = Board.builder()
                .project(project)
                .name("Main Board")
                .build();
        boardRepository.save(defaultBoard);

        return ProjectResponse.from(project);
    }

    public List<ProjectResponse> listMyProjects() {
        User current = currentUserProvider.getCurrentUser();
        return projectMemberRepository.findByUserId(current.getId()).stream()
                .map(pm -> ProjectResponse.from(pm.getProject()))
                .toList();
    }

    public ProjectResponse getProject(Long id) {
        return ProjectResponse.from(findProjectOrThrow(id));
    }

    public Project findProjectOrThrow(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + id));
    }

    public void requireOwner(Long projectId, Long userId) {
        ProjectMember membership = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ForbiddenException("You are not a member of this project"));
        if (membership.getRole() != ProjectRole.OWNER) {
            throw new ForbiddenException("Only the project owner can do this");
        }
    }
}
