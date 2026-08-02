package com.taskpilot.service;

import com.taskpilot.dto.BoardCreateRequest;
import com.taskpilot.dto.BoardResponse;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Board;
import com.taskpilot.model.Project;
import com.taskpilot.repository.BoardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BoardService {

    private final BoardRepository boardRepository;
    private final ProjectService projectService;

    public List<BoardResponse> listBoards(Long projectId) {
        return boardRepository.findByProjectId(projectId).stream()
                .map(BoardResponse::from)
                .toList();
    }

    public BoardResponse createBoard(Long projectId, BoardCreateRequest request) {
        Project project = projectService.findProjectOrThrow(projectId);
        Board board = Board.builder()
                .project(project)
                .name(request.getName())
                .build();
        return BoardResponse.from(boardRepository.save(board));
    }

    public Board findBoardOrThrow(Long id) {
        return boardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Board not found: " + id));
    }
}