package com.taskpilot.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data                 // Lombok: generates getters, setters, toString, equals/hashCode
@NoArgsConstructor     // JPA requires a no-args constructor
@AllArgsConstructor
@Builder               // lets us write User.builder().username(...).build()
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY) // DB auto-increments the id
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password; // will store a BCrypt hash, never plain text (next stage)

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Enumerated(EnumType.STRING) // store "ADMIN"/"MEMBER" as text, not 0/1
    @Column(nullable = false, length = 20)
    @Builder.Default
    private Role role = Role.MEMBER;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist // runs automatically right before the first INSERT
    void prePersist() {
        this.createdAt = LocalDateTime.now();
    }
}