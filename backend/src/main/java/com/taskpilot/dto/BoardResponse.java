package com.taskpilot.dto;

import com.taskpilot.model.Board;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BoardResponse {
    private Long id;
    private Long projectId;
    private String name;
    private LocalDateTime createdAt;

    public static BoardResponse from(Board b) {
        return BoardResponse.builder()
                .id(b.getId())
                .projectId(b.getProject().getId())
                .name(b.getName())
                .createdAt(b.getCreatedAt())
                .build();
    }
}