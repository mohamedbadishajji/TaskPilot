package com.taskpilot;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.testcontainers.containers.PostgreSQLContainer;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Base for integration tests: the full app over HTTP (MockMvc) against a real PostgreSQL
 * in Docker, with the schema built by the Flyway migrations.
 * One container is shared by all test classes; tests use unique names so they don't collide.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class IntegrationTest {

    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16");

    static {
        POSTGRES.start();
    }

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected ObjectMapper json;

    /** A registered user and their login token. */
    protected record TestUser(long id, String username, String token) {
    }

    protected static String unique(String prefix) {
        return prefix + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    protected TestUser registerUser() throws Exception {
        String username = unique("u");
        JsonNode body = readJson(perform(null, HttpMethod.POST, "/api/auth/register", Map.of(
                "username", username,
                "email", username + "@example.com",
                "password", "password123",
                "fullName", "User " + username))
                .andExpect(status().isOk()));
        return new TestUser(body.at("/user/id").asLong(), username, body.get("token").asText());
    }

    /** Creates a project owned by {@code owner} and returns its id. */
    protected long createProject(TestUser owner) throws Exception {
        String key = unique("P").substring(0, 8).toUpperCase();
        return readJson(perform(owner, HttpMethod.POST, "/api/projects", Map.of("key", key, "name", "Project " + key))
                .andExpect(status().isCreated())).get("id").asLong();
    }

    protected void addMember(TestUser owner, long projectId, TestUser member) throws Exception {
        perform(owner, HttpMethod.POST, "/api/projects/" + projectId + "/members", Map.of("userId", member.id()))
                .andExpect(status().isCreated());
    }

    protected JsonNode createTask(TestUser user, long projectId, Map<String, Object> extra) throws Exception {
        Map<String, Object> body = new java.util.HashMap<>(Map.of("projectId", projectId, "title", "Task " + unique("")));
        body.putAll(extra);
        return readJson(perform(user, HttpMethod.POST, "/api/tasks", body).andExpect(status().isCreated()));
    }

    /** Sends a request as {@code user} (or anonymously when null), with an optional JSON body. */
    protected ResultActions perform(TestUser user, HttpMethod method, String url, Object body) throws Exception {
        MockHttpServletRequestBuilder req = request(method, url);
        if (user != null) req.header("Authorization", "Bearer " + user.token());
        if (body != null) req.contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return mvc.perform(req);
    }

    protected ResultActions perform(TestUser user, HttpMethod method, String url) throws Exception {
        return perform(user, method, url, null);
    }

    protected JsonNode readJson(ResultActions result) throws Exception {
        MvcResult r = result.andReturn();
        return json.readTree(r.getResponse().getContentAsString());
    }
}
