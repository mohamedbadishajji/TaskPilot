package com.taskpilot.service;

import com.taskpilot.dto.BoardCreateRequest;
import com.taskpilot.dto.BoardResponse;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Board;
import com.taskpilot.model.Project;
import com.taskpilot.repository.BoardRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true) // default for reads; writes are marked @Transactional
@RequiredArgsConstructor
public class BoardService {

    private final BoardRepository boardRepository;
    private final ProjectService projectService;

    public List<BoardResponse> listBoards(Long projectId) {
        projectService.requireMember(projectId);
        return boardRepository.findByProjectId(projectId).stream()
                .map(BoardResponse::from)
                .toList();
    }

    @Transactional
    public BoardResponse createBoard(Long projectId, BoardCreateRequest request) {
        Project project = projectService.requireOwner(projectId).getProject();
        Board board = Board.builder()
                .project(project)
                .name(request.getName().trim())
                .build();
        return BoardResponse.from(boardRepository.save(board));
    }

    public Board findBoardOrThrow(Long id) {
        return boardRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Board not found: " + id));
    }

    /** Loads a board and checks it belongs to the given project, so a task can't point at another project's board. */
    public Board findBoardInProject(Long boardId, Long projectId) {
        Board board = findBoardOrThrow(boardId);
        if (!board.getProject().getId().equals(projectId)) {
            throw new BadRequestException("Board " + boardId + " does not belong to this project");
        }
        return board;
    }
}
