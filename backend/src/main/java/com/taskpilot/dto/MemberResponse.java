package com.taskpilot.dto;

import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.ProjectRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberResponse {
    private Long id;
    private UserResponse user;
    private ProjectRole role;
    private LocalDateTime joinedAt;

    public static MemberResponse from(ProjectMember pm) {
        return MemberResponse.builder()
                .id(pm.getId())
                .user(UserResponse.from(pm.getUser()))
                .role(pm.getRole())
                .joinedAt(pm.getJoinedAt())
                .build();
    }
}