package com.taskpilot.controller;

import com.taskpilot.dto.BoardCreateRequest;
import com.taskpilot.dto.BoardResponse;
import com.taskpilot.service.BoardService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/boards")
@RequiredArgsConstructor
public class BoardController {

    private final BoardService boardService;

    @GetMapping
    public ResponseEntity<List<BoardResponse>> list(@PathVariable Long projectId) {
        return ResponseEntity.ok(boardService.listBoards(projectId));
    }

    @PostMapping
    public ResponseEntity<BoardResponse> create(@PathVariable Long projectId, @Valid @RequestBody BoardCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(boardService.createBoard(projectId, request));
    }
}