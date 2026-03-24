"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MakeStatusTypeNullable1741450000000 = void 0;
class MakeStatusTypeNullable1741450000000 {
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE task_status_updates ALTER COLUMN status_type DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE task_status_updates ALTER COLUMN due_date DROP NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE task_status_updates ALTER COLUMN status_type SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE task_status_updates ALTER COLUMN due_date SET NOT NULL`);
    }
}
exports.MakeStatusTypeNullable1741450000000 = MakeStatusTypeNullable1741450000000;
//# sourceMappingURL=1741450000000-MakeStatusTypeNullable.js.map