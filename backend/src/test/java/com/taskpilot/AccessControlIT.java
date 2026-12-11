package com.taskpilot;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Who can see and change what. Three people:
 * owner (created the project), member (added by the owner), stranger (not in the project).
 */
class AccessControlIT extends IntegrationTest {

    TestUser owner;
    TestUser member;
    TestUser stranger;
    long projectId;
    long taskId;

    @BeforeEach
    void setUp() throws Exception {
        owner = registerUser();
        member = registerUser();
        stranger = registerUser();
        projectId = createProject(owner);
        addMember(owner, projectId, member);
        taskId = createTask(owner, projectId, Map.of()).get("id").asLong();
    }

    // ---- A stranger can't reach anything in the project ----------------------------

    @Test
    void strangerCannotReadProjectData() throws Exception {
        String p = "/api/projects/" + projectId;
        perform(stranger, HttpMethod.GET, p).andExpect(status().isForbidden());
        perform(stranger, HttpMethod.GET, p + "/boards").andExpect(status().isForbidden());
        perform(stranger, HttpMethod.GET, p + "/members").andExpect(status().isForbidden());
        perform(stranger, HttpMethod.GET, p + "/stats").andExpect(status().isForbidden());
        perform(stranger, HttpMethod.GET, "/api/tasks?projectId=" + projectId).andExpect(status().isForbidden());
        perform(stranger, HttpMethod.GET, "/api/tasks/" + taskId).andExpect(status().isForbidden());
    }

    @Test
    void strangerCannotChangeOrDeleteTasks() throws Exception {
        perform(stranger, HttpMethod.PATCH, "/api/tasks/" + taskId, Map.of("title", "hacked"))
                .andExpect(status().isForbidden());
        perform(stranger, HttpMethod.DELETE, "/api/tasks/" + taskId).andExpect(status().isForbidden());
        perform(stranger, HttpMethod.POST, "/api/tasks", Map.of("projectId", projectId, "title", "spam"))
                .andExpect(status().isForbidden());

        perform(owner, HttpMethod.GET, "/api/tasks/" + taskId)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(org.hamcrest.Matchers.not("hacked")));
    }

    @Test
    void strangerCannotAddThemselvesOrRemoveOthers() throws Exception {
        String members = "/api/projects/" + projectId + "/members";
        perform(stranger, HttpMethod.POST, members, Map.of("userId", stranger.id())).andExpect(status().isForbidden());
        perform(stranger, HttpMethod.DELETE, members + "/" + member.id()).andExpect(status().isForbidden());
        perform(stranger, HttpMethod.POST, "/api/projects/" + projectId + "/boards", Map.of("name", "x"))
                .andExpect(status().isForbidden());
    }

    @Test
    void unfilteredTaskListOnlyContainsOwnProjects() throws Exception {
        long strangersProject = createProject(stranger);
        createTask(stranger, strangersProject, Map.of());

        JsonNode visibleToStranger = readJson(perform(stranger, HttpMethod.GET, "/api/tasks").andExpect(status().isOk()));
        assertThat(visibleToStranger).isNotEmpty();
        visibleToStranger.forEach(t -> assertThat(t.get("projectId").asLong()).isEqualTo(strangersProject));

        JsonNode visibleToOwner = readJson(perform(owner, HttpMethod.GET, "/api/tasks").andExpect(status().isOk()));
        visibleToOwner.forEach(t -> assertThat(t.get("projectId").asLong()).isNotEqualTo(strangersProject));
    }

    @Test
    void unknownProjectIs404() throws Exception {
        perform(owner, HttpMethod.GET, "/api/projects/999999999").andExpect(status().isNotFound());
    }

    // ---- Members can work on tasks, but not manage the project ---------------------

    @Test
    void memberCanReadAndUpdateTasks() throws Exception {
        perform(member, HttpMethod.GET, "/api/projects/" + projectId + "/members").andExpect(status().isOk());
        perform(member, HttpMethod.PATCH, "/api/tasks/" + taskId, Map.of("status", "IN_PROGRESS"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }

    @Test
    void memberCannotManageMembersOrSeeOwnerOnlyPages() throws Exception {
        TestUser other = registerUser();
        String members = "/api/projects/" + projectId + "/members";
        perform(member, HttpMethod.POST, members, Map.of("userId", other.id())).andExpect(status().isForbidden());
        perform(member, HttpMethod.DELETE, members + "/" + owner.id()).andExpect(status().isForbidden());
        perform(member, HttpMethod.GET, "/api/projects/" + projectId + "/stats").andExpect(status().isForbidden());
        perform(member, HttpMethod.GET, members + "/" + owner.id() + "/notes").andExpect(status().isForbidden());
    }

    @Test
    void onlyReporterOrOwnerCanDeleteATask() throws Exception {
        // created by the owner -> a plain member can't delete it
        perform(member, HttpMethod.DELETE, "/api/tasks/" + taskId).andExpect(status().isForbidden());

        // created by the member -> the member can delete it
        long membersTask = createTask(member, projectId, Map.of()).get("id").asLong();
        perform(member, HttpMethod.DELETE, "/api/tasks/" + membersTask).andExpect(status().isNoContent());

        // the owner can delete any task in the project
        perform(owner, HttpMethod.DELETE, "/api/tasks/" + taskId).andExpect(status().isNoContent());
        perform(owner, HttpMethod.GET, "/api/tasks/" + taskId).andExpect(status().isNotFound());
    }

    // ---- Tasks can only point at people and boards of the same project -------------

    @Test
    void assigneeMustBeAProjectMember() throws Exception {
        perform(owner, HttpMethod.POST, "/api/tasks",
                Map.of("projectId", projectId, "title", "t", "assigneeId", stranger.id()))
                .andExpect(status().isBadRequest());
        perform(owner, HttpMethod.PATCH, "/api/tasks/" + taskId, Map.of("assigneeId", stranger.id()))
                .andExpect(status().isBadRequest());
        perform(owner, HttpMethod.PATCH, "/api/tasks/" + taskId, Map.of("assigneeId", member.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignee.id").value(member.id()));
    }

    @Test
    void boardMustBelongToTheSameProject() throws Exception {
        long otherProject = createProject(owner);
        long otherBoard = readJson(perform(owner, HttpMethod.GET, "/api/projects/" + otherProject + "/boards"))
                .get(0).get("id").asLong();

        perform(owner, HttpMethod.PATCH, "/api/tasks/" + taskId, Map.of("boardId", otherBoard))
                .andExpect(status().isBadRequest());
    }

    // ---- Membership changes ---------------------------------------------------------

    @Test
    void removingAMemberUnassignsTheirTasks() throws Exception {
        long assigned = createTask(owner, projectId, Map.of("assigneeId", member.id())).get("id").asLong();

        perform(owner, HttpMethod.DELETE, "/api/projects/" + projectId + "/members/" + member.id())
                .andExpect(status().isNoContent());

        perform(owner, HttpMethod.GET, "/api/tasks/" + assigned)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignee").doesNotExist());
        perform(member, HttpMethod.GET, "/api/projects/" + projectId).andExpect(status().isForbidden());
    }

    @Test
    void memberCanLeaveButLastOwnerCannot() throws Exception {
        String members = "/api/projects/" + projectId + "/members/";
        perform(member, HttpMethod.DELETE, members + member.id()).andExpect(status().isNoContent());
        perform(owner, HttpMethod.DELETE, members + owner.id()).andExpect(status().isBadRequest());
    }

    @Test
    void notesAreOwnerOnlyAndAboutMembers() throws Exception {
        String notes = "/api/projects/" + projectId + "/members/";
        perform(owner, HttpMethod.POST, notes + member.id() + "/notes", Map.of("content", "Great work"))
                .andExpect(status().isCreated());
        perform(owner, HttpMethod.POST, notes + stranger.id() + "/notes", Map.of("content", "x"))
                .andExpect(status().isBadRequest());
        perform(owner, HttpMethod.GET, notes + member.id() + "/notes")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].content").value("Great work"));
    }

    @Test
    void userDirectoryDoesNotExposeEmails() throws Exception {
        JsonNode users = readJson(perform(stranger, HttpMethod.GET, "/api/users").andExpect(status().isOk()));
        assertThat(users).isNotEmpty();
        users.forEach(u -> assertThat(u.has("email") && !u.get("email").isNull()).isFalse());
    }
}
