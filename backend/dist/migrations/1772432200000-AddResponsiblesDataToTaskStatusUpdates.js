"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddResponsiblesDataToTaskStatusUpdates1772432200000 = void 0;
const typeorm_1 = require("typeorm");
class AddResponsiblesDataToTaskStatusUpdates1772432200000 {
    async up(queryRunner) {
        await queryRunner.addColumn('task_status_updates', new typeorm_1.TableColumn({
            name: 'responsibles_data',
            type: 'jsonb',
            isNullable: true,
            default: null,
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropColumn('task_status_updates', 'responsibles_data');
    }
}
exports.AddResponsiblesDataToTaskStatusUpdates1772432200000 = AddResponsiblesDataToTaskStatusUpdates1772432200000;
//# sourceMappingURL=1772432200000-AddResponsiblesDataToTaskStatusUpdates.js.map