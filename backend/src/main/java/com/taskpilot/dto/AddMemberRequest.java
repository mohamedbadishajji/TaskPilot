package com.taskpilot.dto;

import com.taskpilot.model.ProjectRole;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AddMemberRequest {
    @NotNull
    private Long userId;

    private ProjectRole role = ProjectRole.MEMBER;
}