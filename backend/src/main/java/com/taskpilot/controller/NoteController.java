package com.taskpilot.controller;

import com.taskpilot.dto.NoteCreateRequest;
import com.taskpilot.dto.NoteResponse;
import com.taskpilot.service.NoteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/members/{userId}/notes")
@RequiredArgsConstructor
public class NoteController {

    private final NoteService noteService;

    @GetMapping
    public ResponseEntity<List<NoteResponse>> list(@PathVariable Long projectId, @PathVariable Long userId) {
        return ResponseEntity.ok(noteService.listNotes(projectId, userId));
    }

    @PostMapping
    public ResponseEntity<NoteResponse> create(@PathVariable Long projectId, @PathVariable Long userId,
                                                @Valid @RequestBody NoteCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(noteService.addNote(projectId, userId, request));
    }
}
