package com.taskpilot.dto;

import com.taskpilot.model.ProjectRole;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MemberStatsResponse {
    private UserResponse user;
    private ProjectRole role;
    private long assignedCount;
    private long todoCount;
    private long inProgressCount;
    private long inReviewCount;
    private long doneCount;
    private double completionRate;
}
