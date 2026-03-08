"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddDueDateToTaskStatusUpdates1772432500000 = void 0;
const typeorm_1 = require("typeorm");
class AddDueDateToTaskStatusUpdates1772432500000 {
    async up(queryRunner) {
        await queryRunner.addColumn('task_status_updates', new typeorm_1.TableColumn({
            name: 'due_date',
            type: 'date',
            isNullable: true,
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropColumn('task_status_updates', 'due_date');
    }
}
exports.AddDueDateToTaskStatusUpdates1772432500000 = AddDueDateToTaskStatusUpdates1772432500000;
//# sourceMappingURL=1772432500000-AddDueDateToTaskStatusUpdates.js.map