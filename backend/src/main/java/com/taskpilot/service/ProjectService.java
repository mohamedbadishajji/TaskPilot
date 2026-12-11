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
@Transactional(readOnly = true) // default for reads; writes are marked @Transactional
@RequiredArgsConstructor
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final BoardRepository boardRepository;
    private final CurrentUserProvider currentUserProvider;

    @Transactional
    public ProjectResponse createProject(ProjectCreateRequest request) {
        String key = request.getKey().trim().toUpperCase();
        if (projectRepository.existsByKey(key)) {
            throw new BadRequestException("Project key already in use");
        }

        User owner = currentUserProvider.getCurrentUser();

        Project project = Project.builder()
                .key(key)
                .name(request.getName().trim())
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
        return ProjectResponse.from(requireMember(id).getProject());
    }

    public Project findProjectOrThrow(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found: " + id));
    }

    // ---- Access control -------------------------------------------------------
    // Every read or write on project data goes through one of these two checks.
    // 404 if the project doesn't exist, 403 if the current user isn't allowed in.

    /** The current user must belong to the project (any role). Returns their membership. */
    public ProjectMember requireMember(Long projectId) {
        findProjectOrThrow(projectId);
        User current = currentUserProvider.getCurrentUser();
        return projectMemberRepository.findByProjectIdAndUserId(projectId, current.getId())
                .orElseThrow(() -> new ForbiddenException("You are not a member of this project"));
    }

    /** The current user must be an OWNER of the project. Returns their membership. */
    public ProjectMember requireOwner(Long projectId) {
        ProjectMember membership = requireMember(projectId);
        if (membership.getRole() != ProjectRole.OWNER) {
            throw new ForbiddenException("Only the project owner can do this");
        }
        return membership;
    }

    /** True if the given user belongs to the project. */
    public boolean isMember(Long projectId, Long userId) {
        return projectMemberRepository.existsByProjectIdAndUserId(projectId, userId);
    }
}
