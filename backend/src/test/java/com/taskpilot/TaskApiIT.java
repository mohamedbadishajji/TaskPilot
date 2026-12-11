package com.taskpilot;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Task updates: validation, clearing fields, conflict detection, filtering and paging. */
class TaskApiIT extends IntegrationTest {

    TestUser owner;
    TestUser member;
    long projectId;

    @BeforeEach
    void setUp() throws Exception {
        owner = registerUser();
        member = registerUser();
        projectId = createProject(owner);
        addMember(owner, projectId, member);
    }

    @Test
    void patchIsValidated() throws Exception {
        long id = createTask(owner, projectId, Map.of()).get("id").asLong();
        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("title", "   "))
                .andExpect(status().isBadRequest());
        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("title", "x".repeat(256)))
                .andExpect(status().isBadRequest());
        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("status", "FINISHED"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void assigneeAndDueDateCanBeCleared() throws Exception {
        long id = createTask(owner, projectId, Map.of("assigneeId", member.id(), "dueDate", "2030-01-15"))
                .get("id").asLong();

        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("clearAssignee", true, "clearDueDate", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignee").doesNotExist())
                .andExpect(jsonPath("$.dueDate").doesNotExist());
    }

    @Test
    void staleVersionIsRejectedWith409() throws Exception {
        JsonNode task = createTask(owner, projectId, Map.of());
        long id = task.get("id").asLong();
        long seenVersion = task.get("version").asLong();

        // Someone else saves first...
        perform(member, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("title", "Member's edit", "version", seenVersion))
                .andExpect(status().isOk());

        // ...so the owner's edit, based on the old version, must not overwrite it.
        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("title", "Owner's edit", "version", seenVersion))
                .andExpect(status().isConflict());
        perform(owner, HttpMethod.GET, "/api/tasks/" + id).andExpect(jsonPath("$.title").value("Member's edit"));
    }

    @Test
    void filterSearchTreatsWildcardsLiterally() throws Exception {
        createTask(owner, projectId, Map.of("title", "Reach 100% coverage"));
        createTask(owner, projectId, Map.of("title", "Reach 1000 users"));

        JsonNode found = readJson(mvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/tasks")
                                .header("Authorization", "Bearer " + owner.token())
                                .param("projectId", String.valueOf(projectId))
                                .param("search", "100%"))
                .andExpect(status().isOk()));
        assertThat(found).hasSize(1);
        assertThat(found.get(0).get("title").asText()).isEqualTo("Reach 100% coverage");
    }

    @Test
    void listIsPagedWithTotalHeader() throws Exception {
        for (int i = 0; i < 3; i++) createTask(owner, projectId, Map.of());

        JsonNode page = readJson(perform(owner, HttpMethod.GET, "/api/tasks?projectId=" + projectId + "&size=2&page=0")
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "3")));
        assertThat(page).hasSize(2);
    }

    @Test
    void completedAtFollowsTheDoneStatus() throws Exception {
        long id = createTask(owner, projectId, Map.of()).get("id").asLong();

        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("status", "DONE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedAt").isNotEmpty());

        perform(owner, HttpMethod.PATCH, "/api/tasks/" + id, Map.of("status", "IN_REVIEW"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedAt").doesNotExist());
    }

    @Test
    void labelsAreTrimmedAndBlankOnesDropped() throws Exception {
        JsonNode task = createTask(owner, projectId, Map.of("labels", java.util.List.of(" backend ", "", "ci")));
        assertThat(task.get("labels")).hasSize(2);
        assertThat(task.get("labels").toString()).contains("\"backend\"").contains("\"ci\"");
    }
}
