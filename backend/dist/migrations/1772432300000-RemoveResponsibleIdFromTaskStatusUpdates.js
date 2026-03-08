"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoveResponsibleIdFromTaskStatusUpdates1772432300000 = void 0;
class RemoveResponsibleIdFromTaskStatusUpdates1772432300000 {
    async up(queryRunner) {
        // Удаляем foreign key constraint
        await queryRunner.query(`
      ALTER TABLE task_status_updates
      DROP CONSTRAINT IF EXISTS FK_task_status_updates_responsible
    `);
        // Удаляем колонку
        await queryRunner.dropColumn('task_status_updates', 'responsible_id');
    }
    async down(queryRunner) {
        // Если нужно откатить - добавляем колонку обратно
        await queryRunner.query(`
      ALTER TABLE task_status_updates
      ADD COLUMN responsible_id uuid NULL
    `);
        await queryRunner.query(`
      ALTER TABLE task_status_updates
      ADD CONSTRAINT FK_task_status_updates_responsible
      FOREIGN KEY (responsible_id)
      REFERENCES users(id)
      ON DELETE SET NULL
    `);
    }
}
exports.RemoveResponsibleIdFromTaskStatusUpdates1772432300000 = RemoveResponsibleIdFromTaskStatusUpdates1772432300000;
//# sourceMappingURL=1772432300000-RemoveResponsibleIdFromTaskStatusUpdates.js.map