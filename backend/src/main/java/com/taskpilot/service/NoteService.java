package com.taskpilot.service;

import com.taskpilot.dto.NoteCreateRequest;
import com.taskpilot.dto.NoteResponse;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Note;
import com.taskpilot.model.Project;
import com.taskpilot.model.User;
import com.taskpilot.repository.NoteRepository;
import com.taskpilot.repository.UserRepository;
import com.taskpilot.security.CurrentUserProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NoteService {

    private final NoteRepository noteRepository;
    private final UserRepository userRepository;
    private final ProjectService projectService;
    private final CurrentUserProvider currentUserProvider;

    public List<NoteResponse> listNotes(Long projectId, Long targetUserId) {
        User current = currentUserProvider.getCurrentUser();
        projectService.requireOwner(projectId, current.getId());
        return noteRepository.findByProjectIdAndTargetUserIdOrderByCreatedAtDesc(projectId, targetUserId).stream()
                .map(NoteResponse::from)
                .toList();
    }

    @Transactional
    public NoteResponse addNote(Long projectId, Long targetUserId, NoteCreateRequest request) {
        User current = currentUserProvider.getCurrentUser();
        projectService.requireOwner(projectId, current.getId());

        Project project = projectService.findProjectOrThrow(projectId);
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));

        Note note = Note.builder()
                .project(project)
                .targetUser(target)
                .author(current)
                .content(request.getContent())
                .build();

        return NoteResponse.from(noteRepository.save(note));
    }
}
