package com.taskpilot;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthIT extends IntegrationTest {

    @Value("${taskpilot.jwt.secret}")
    String secret;

    @Test
    void protectedEndpointWithoutTokenIs401Json() throws Exception {
        mvc.perform(get("/api/projects"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void garbageTokenIs401NotA500() throws Exception {
        mvc.perform(get("/api/projects").header("Authorization", "Bearer not.a.jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void expiredTokenIs401() throws Exception {
        TestUser user = registerUser();
        String expired = Jwts.builder()
                .subject(user.username())
                .issuedAt(new Date(System.currentTimeMillis() - 7_200_000))
                .expiration(new Date(System.currentTimeMillis() - 3_600_000))
                .signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)))
                .compact();

        mvc.perform(get("/api/projects").header("Authorization", "Bearer " + expired))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenSignedWithAnotherKeyIs401() throws Exception {
        TestUser user = registerUser();
        String forged = Jwts.builder()
                .subject(user.username())
                .expiration(new Date(System.currentTimeMillis() + 3_600_000))
                .signWith(Keys.hmacShaKeyFor("change-this-super-secret-key-in-production-min-32-bytes".getBytes(StandardCharsets.UTF_8)))
                .compact();

        mvc.perform(get("/api/projects").header("Authorization", "Bearer " + forged))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginWorksAndWrongPasswordIs401() throws Exception {
        TestUser user = registerUser();
        mvc.perform(login(user.username(), "password123", "10.0.0.1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").exists());
        mvc.perform(login(user.username(), "wrong-password", "10.0.0.1"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void repeatedFailedLoginsAreRateLimited() throws Exception {
        TestUser user = registerUser();
        String address = "10.0.0.2";
        for (int i = 0; i < 5; i++) {
            mvc.perform(login(user.username(), "wrong-password", address)).andExpect(status().isUnauthorized());
        }

        // Now blocked, even with the right password...
        mvc.perform(login(user.username(), "password123", address))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));

        // ...but only from that address: the real user elsewhere can still sign in.
        mvc.perform(login(user.username(), "password123", "10.0.0.3")).andExpect(status().isOk());
    }

    @Test
    void registrationValidatesInput() throws Exception {
        perform(null, HttpMethod.POST, "/api/auth/register", Map.of(
                "username", "a b", "email", "not-an-email", "password", "short", "fullName", ""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void duplicateUsernameIsRejected() throws Exception {
        TestUser user = registerUser();
        perform(null, HttpMethod.POST, "/api/auth/register", Map.of(
                "username", user.username(), "email", unique("e") + "@example.com",
                "password", "password123", "fullName", "Dup"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Username already taken"));
    }

    private MockHttpServletRequestBuilder login(String username, String password, String address) throws Exception {
        return post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("username", username, "password", password)))
                .with(req -> {
                    req.setRemoteAddr(address);
                    return req;
                });
    }
}
