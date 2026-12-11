package com.taskpilot.dto;

import com.taskpilot.model.Role;
import com.taskpilot.model.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

// Never return the User entity directly from a controller — it has the password hash on it.
// This DTO is the "safe" shape we actually expose over the API.
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse {
    private Long id;
    private String username;
    private String email;
    private String fullName;
    private Role role;

    public static UserResponse from(User u) {
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .email(u.getEmail())
                .fullName(u.getFullName())
                .role(u.getRole())
                .build();
    }

    // For listing people you don't share a project with yet (e.g. when adding members):
    // no email, so the user directory can't be used to harvest addresses.
    public static UserResponse publicFrom(User u) {
        return UserResponse.builder()
                .id(u.getId())
                .username(u.getUsername())
                .fullName(u.getFullName())
                .build();
    }
}