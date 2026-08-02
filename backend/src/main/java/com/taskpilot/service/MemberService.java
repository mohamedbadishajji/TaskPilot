package com.taskpilot.service;

import com.taskpilot.dto.AddMemberRequest;
import com.taskpilot.dto.MemberResponse;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Project;
import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.User;
import com.taskpilot.repository.ProjectMemberRepository;
import com.taskpilot.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class MemberService {

    private final ProjectMemberRepository projectMemberRepository;
    private final UserRepository userRepository;
    private final ProjectService projectService;

    public List<MemberResponse> listMembers(Long projectId) {
        return projectMemberRepository.findByProjectId(projectId).stream()
                .map(MemberResponse::from)
                .toList();
    }

    @Transactional
    public MemberResponse addMember(Long projectId, AddMemberRequest request) {
        Project project = projectService.findProjectOrThrow(projectId);
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getUserId()));

        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, user.getId())) {
            throw new BadRequestException("User is already a member of this project");
        }

        ProjectMember member = ProjectMember.builder()
                .project(project)
                .user(user)
                .role(request.getRole())
                .build();

        return MemberResponse.from(projectMemberRepository.save(member));
    }

    @Transactional
    public void removeMember(Long projectId, Long userId) {
        if (!projectMemberRepository.existsByProjectIdAndUserId(projectId, userId)) {
            throw new ResourceNotFoundException("Membership not found");
        }
        projectMemberRepository.deleteByProjectIdAndUserId(projectId, userId);
    }
}