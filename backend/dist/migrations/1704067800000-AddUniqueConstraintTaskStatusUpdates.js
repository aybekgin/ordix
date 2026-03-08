"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddUniqueConstraintTaskStatusUpdates1704067800000 = void 0;
class AddUniqueConstraintTaskStatusUpdates1704067800000 {
    async up(queryRunner) {
        // Добавляем уникальный индекс чтобы не было двух записей для одного issue в один день
        await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_task_status_unique_per_day
      ON task_status_updates(issue_id, DATE(created_at))
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS idx_task_status_unique_per_day`);
    }
}
exports.AddUniqueConstraintTaskStatusUpdates1704067800000 = AddUniqueConstraintTaskStatusUpdates1704067800000;
//# sourceMappingURL=1704067800000-AddUniqueConstraintTaskStatusUpdates.js.map