package com.taskpilot.controller;

import com.taskpilot.dto.AddMemberRequest;
import com.taskpilot.dto.MemberResponse;
import com.taskpilot.service.MemberService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/members")
@RequiredArgsConstructor
public class MemberController {

    private final MemberService memberService;

    @GetMapping
    public ResponseEntity<List<MemberResponse>> list(@PathVariable Long projectId) {
        return ResponseEntity.ok(memberService.listMembers(projectId));
    }

    @PostMapping
    public ResponseEntity<MemberResponse> add(@PathVariable Long projectId, @Valid @RequestBody AddMemberRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(memberService.addMember(projectId, request));
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> remove(@PathVariable Long projectId, @PathVariable Long userId) {
        memberService.removeMember(projectId, userId);
        return ResponseEntity.noContent().build();
    }
}