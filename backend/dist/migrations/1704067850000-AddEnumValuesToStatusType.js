"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddEnumValuesToStatusType1704067850000 = void 0;
class AddEnumValuesToStatusType1704067850000 {
    async up(queryRunner) {
        // Добавляем CLOSED и FROZEN к enum status_type_enum
        await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'CLOSED'`);
        await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'FROZEN'`);
    }
    async down(queryRunner) {
        // PostgreSQL не позволяет удалять значения из enum, поэтому откатить нельзя
        // Нужно вручную пересоздать тип если необходимо откатиться
    }
}
exports.AddEnumValuesToStatusType1704067850000 = AddEnumValuesToStatusType1704067850000;
//# sourceMappingURL=1704067850000-AddEnumValuesToStatusType.js.map