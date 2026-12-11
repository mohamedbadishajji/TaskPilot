package com.taskpilot.service;

import com.taskpilot.dto.NoteCreateRequest;
import com.taskpilot.dto.NoteResponse;
import com.taskpilot.exception.BadRequestException;
import com.taskpilot.exception.ResourceNotFoundException;
import com.taskpilot.model.Note;
import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.User;
import com.taskpilot.repository.NoteRepository;
import com.taskpilot.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

// Private notes a project owner keeps about a member. Only owners can read or write them.
@Service
@Transactional(readOnly = true) // default for reads; writes are marked @Transactional
@RequiredArgsConstructor
public class NoteService {

    private final NoteRepository noteRepository;
    private final UserRepository userRepository;
    private final ProjectService projectService;

    public List<NoteResponse> listNotes(Long projectId, Long targetUserId) {
        projectService.requireOwner(projectId);
        return noteRepository.findByProjectIdAndTargetUserIdOrderByCreatedAtDesc(projectId, targetUserId).stream()
                .map(NoteResponse::from)
                .toList();
    }

    @Transactional
    public NoteResponse addNote(Long projectId, Long targetUserId, NoteCreateRequest request) {
        ProjectMember owner = projectService.requireOwner(projectId);

        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));
        if (!projectService.isMember(projectId, targetUserId)) {
            throw new BadRequestException("Notes can only be written about members of this project");
        }

        Note note = Note.builder()
                .project(owner.getProject())
                .targetUser(target)
                .author(owner.getUser())
                .content(request.getContent().trim())
                .build();

        return NoteResponse.from(noteRepository.save(note));
    }
}
