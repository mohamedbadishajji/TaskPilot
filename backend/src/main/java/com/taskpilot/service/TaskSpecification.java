package com.taskpilot.service;

import com.taskpilot.dto.TaskFilterRequest;
import com.taskpilot.model.Task;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

public final class TaskSpecification {

    private TaskSpecification() {
    }

    /**
     * Builds the WHERE clause for task filtering.
     *
     * @param visibleProjectIds the projects the caller belongs to; results never leave this set
     */
    public static Specification<Task> withFilters(TaskFilterRequest filter, Collection<Long> visibleProjectIds) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(root.get("project").get("id").in(visibleProjectIds));

            if (filter.getStatus() != null) {
                predicates.add(cb.equal(root.get("status"), filter.getStatus()));
            }
            if (filter.getPriority() != null) {
                predicates.add(cb.equal(root.get("priority"), filter.getPriority()));
            }
            if (filter.getAssigneeId() != null) {
                predicates.add(cb.equal(root.get("assignee").get("id"), filter.getAssigneeId()));
            }
            if (filter.getLabel() != null && !filter.getLabel().isBlank()) {
                predicates.add(cb.isMember(filter.getLabel().trim(), root.get("labels")));
            }
            if (filter.getSearch() != null && !filter.getSearch().isBlank()) {
                String like = "%" + escapeLike(filter.getSearch().trim().toLowerCase()) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like, '\\'),
                        cb.like(cb.lower(root.get("description")), like, '\\')
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    // So a search for "100%" matches the text "100%" instead of acting as a wildcard.
    private static String escapeLike(String text) {
        return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
