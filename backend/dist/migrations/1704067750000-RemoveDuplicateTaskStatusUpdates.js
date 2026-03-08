"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoveDuplicateTaskStatusUpdates1704067750000 = void 0;
class RemoveDuplicateTaskStatusUpdates1704067750000 {
    async up(queryRunner) {
        // Удаляем дубликаты, оставляя только последнюю запись для каждого issue и даты
        await queryRunner.query(`
      DELETE FROM task_status_updates tsu
      WHERE id NOT IN (
        SELECT DISTINCT ON (issue_id, DATE(created_at)) id
        FROM task_status_updates
        ORDER BY issue_id, DATE(created_at), created_at DESC
      )
    `);
    }
    async down(queryRunner) {
        // Отката нет - удаленные данные восстановить нельзя
    }
}
exports.RemoveDuplicateTaskStatusUpdates1704067750000 = RemoveDuplicateTaskStatusUpdates1704067750000;
//# sourceMappingURL=1704067750000-RemoveDuplicateTaskStatusUpdates.js.map