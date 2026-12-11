package com.taskpilot.repository;

import com.taskpilot.model.ProjectMember;
import com.taskpilot.model.ProjectRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {
    List<ProjectMember> findByProjectId(Long projectId);
    List<ProjectMember> findByUserId(Long userId);
    Optional<ProjectMember> findByProjectIdAndUserId(Long projectId, Long userId);
    boolean existsByProjectIdAndUserId(Long projectId, Long userId);
    long countByProjectIdAndRole(Long projectId, ProjectRole role);

    @Query("select pm.project.id from ProjectMember pm where pm.user.id = :userId")
    List<Long> findProjectIdsByUserId(Long userId);
}
