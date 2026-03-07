-- Delete data for 2026-03-02
-- Start transaction for safety
BEGIN;

-- Delete task status updates created on 2026-03-02
DELETE FROM task_status_updates
WHERE DATE(created_at) = '2026-03-02';

-- Delete issues created on 2026-03-02
DELETE FROM issues
WHERE DATE(created_at) = '2026-03-02';

-- Delete projects created on 2026-03-02
DELETE FROM projects
WHERE DATE(created_at) = '2026-03-02';

-- Commit transaction
COMMIT;
