package com.taskpilot.dto;

import com.taskpilot.model.Project;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponse {
    private Long id;
    private String key;
    private String name;
    private String description;
    private UserResponse owner;
    private LocalDateTime createdAt;

    public static ProjectResponse from(Project p) {
        return ProjectResponse.builder()
                .id(p.getId())
                .key(p.getKey())
                .name(p.getName())
                .description(p.getDescription())
                .owner(UserResponse.from(p.getOwner()))
                .createdAt(p.getCreatedAt())
                .build();
    }
}