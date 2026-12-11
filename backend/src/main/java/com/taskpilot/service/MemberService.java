package com.taskpilot.service;

import com.taskpilot.dto.AddMemberRequest;
import com.taskpilot.dto.MemberResponse;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.exception.ForbiddenException;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Project;
import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.ProjectRole;
import com.taskpilot.model.User;
import com.taskpilot.repository.ProjectMemberRepository;
import com.taskpilot.repository.TaskRepository;
import com.taskpilot.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true) // default for reads; writes are marked @Transactional
@RequiredArgsConstructor
public class MemberService {

    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final ProjectService projectService;

    public List<MemberResponse> listMembers(Long projectId) {
        projectService.requireMember(projectId);
        return projectMemberRepository.findByProjectId(projectId).stream()
                .map(MemberResponse::from)
                .toList();
    }

    @Transactional
    public MemberResponse addMember(Long projectId, AddMemberRequest request) {
        Project project = projectService.requireOwner(projectId).getProject();
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getUserId()));

        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, user.getId())) {
            throw new BadRequestException("User is already a member of this project");
        }

        ProjectMember member = ProjectMember.builder()
                .project(project)
                .user(user)
                .role(request.getRole() != null ? request.getRole() : ProjectRole.MEMBER)
                .build();

        return MemberResponse.from(projectMemberRepository.save(member));
    }

    // Owners can remove anyone; a regular member can only remove themselves (leave the project).
    // A project can never be left without an owner.
    @Transactional
    public void removeMember(Long projectId, Long userId) {
        ProjectMember caller = projectService.requireMember(projectId);
        boolean removingSelf = caller.getUser().getId().equals(userId);
        if (caller.getRole() != ProjectRole.OWNER && !removingSelf) {
            throw new ForbiddenException("Only the project owner can remove other members");
        }

        ProjectMember target = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Membership not found"));

        if (target.getRole() == ProjectRole.OWNER
                && projectMemberRepository.countByProjectIdAndRole(projectId, ProjectRole.OWNER) <= 1) {
            throw new BadRequestException("A project must keep at least one owner");
        }

        taskRepository.unassignUserInProject(projectId, userId); // don't leave tasks assigned to an outsider
        projectMemberRepository.delete(target);
    }
}
