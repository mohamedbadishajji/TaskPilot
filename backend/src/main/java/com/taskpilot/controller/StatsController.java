package com.taskpilot.controller;

import com.taskpilot.dto.ProjectStatsResponse;
import com.taskpilot.service.StatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/projects/{projectId}/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;

    @GetMapping
    public ResponseEntity<ProjectStatsResponse> get(@PathVariable Long projectId) {
        return ResponseEntity.ok(statsService.getProjectStats(projectId));
    }
}
