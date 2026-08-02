package com.taskpilot.dto;

import com.taskpilot.model.Note;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NoteResponse {
    private Long id;
    private UserResponse author;
    private String content;
    private LocalDateTime createdAt;

    public static NoteResponse from(Note n) {
        return NoteResponse.builder()
                .id(n.getId())
                .author(UserResponse.from(n.getAuthor()))
                .content(n.getContent())
                .createdAt(n.getCreatedAt())
                .build();
    }
}
