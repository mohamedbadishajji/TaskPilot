-- Optimistic locking for tasks: every update bumps the version.
ALTER TABLE tasks ADD COLUMN version BIGINT NOT NULL DEFAULT 0;

-- Indexes for the lookups the app runs on every page: PostgreSQL doesn't index foreign keys itself.
CREATE INDEX idx_tasks_project_status   ON tasks (project_id, status);
CREATE INDEX idx_tasks_assignee         ON tasks (assignee_id);
CREATE INDEX idx_tasks_board            ON tasks (board_id);
CREATE INDEX idx_task_labels_task       ON task_labels (task_id);
CREATE INDEX idx_task_labels_label      ON task_labels (label);
CREATE INDEX idx_project_members_user   ON project_members (user_id);
CREATE INDEX idx_boards_project         ON boards (project_id);
CREATE INDEX idx_notes_project_target   ON notes (project_id, target_user_id, created_at);
