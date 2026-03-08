"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddResponsibleToTaskStatusUpdates1772432100000 = void 0;
const typeorm_1 = require("typeorm");
class AddResponsibleToTaskStatusUpdates1772432100000 {
    async up(queryRunner) {
        await queryRunner.addColumn('task_status_updates', new typeorm_1.TableColumn({
            name: 'responsible_id',
            type: 'uuid',
            isNullable: true,
        }));
        // Добавляем foreign key constraint
        await queryRunner.query(`
      ALTER TABLE task_status_updates
      ADD CONSTRAINT FK_task_status_updates_responsible
      FOREIGN KEY (responsible_id)
      REFERENCES users(id)
      ON DELETE SET NULL
    `);
    }
    async down(queryRunner) {
        await queryRunner.query(`
      ALTER TABLE task_status_updates
      DROP CONSTRAINT FK_task_status_updates_responsible
    `);
        await queryRunner.dropColumn('task_status_updates', 'responsible_id');
    }
}
exports.AddResponsibleToTaskStatusUpdates1772432100000 = AddResponsibleToTaskStatusUpdates1772432100000;
//# sourceMappingURL=1772432100000-AddResponsibleToTaskStatusUpdates.js.map