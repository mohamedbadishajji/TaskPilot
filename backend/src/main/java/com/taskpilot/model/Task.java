package com.taskpilot.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "tasks")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "board_id") // nullable: a task can exist without being on a board yet
    private Board board;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TaskStatus status = TaskStatus.TODO; // this is what "status tracking" is built on

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TaskPriority priority = TaskPriority.MEDIUM;

    // The "assignee" feature: who's doing the work. Nullable = can be unassigned.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignee_id")
    private User assignee;

    // Who created the task — always set, never null.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;

    @Column(name = "due_date")
    private LocalDate dueDate;

    // @ElementCollection: a set of plain strings, not a full entity of its own.
    // Hibernate stores this as a separate "task_labels" table (task_id, label) behind the scenes.
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "task_labels", joinColumns = @JoinColumn(name = "task_id"))
    @Column(name = "label")
    @Builder.Default
    private Set<String> labels = new HashSet<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    // Optimistic locking: Hibernate bumps this on every update and refuses to save
    // a copy that was loaded before someone else's change.
    @Version
    @Column(nullable = false)
    private Long version;

    // When the task last reached DONE (null while it isn't done). Feeds the completion trend.
    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    /** Changes the status and keeps completedAt in step with it. */
    public void moveTo(TaskStatus newStatus) {
        if (newStatus == TaskStatus.DONE && this.status != TaskStatus.DONE) {
            this.completedAt = LocalDateTime.now();
        } else if (newStatus != TaskStatus.DONE) {
            this.completedAt = null;
        }
        this.status = newStatus;
    }

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate // runs before every UPDATE — keeps updatedAt accurate whenever a task changes (e.g. status move)
    void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}