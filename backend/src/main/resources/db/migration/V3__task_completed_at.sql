-- When a task reached DONE, for the "completed per day" trend on the team overview.
ALTER TABLE tasks ADD COLUMN completed_at TIMESTAMP(6);

-- Tasks already done: their last update is the best record of when that happened.
UPDATE tasks SET completed_at = updated_at WHERE status = 'DONE';

CREATE INDEX idx_tasks_project_completed ON tasks (project_id, completed_at);
