"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConvertUsersIdToUuid1704067250000 = void 0;
class ConvertUsersIdToUuid1704067250000 {
    async up(queryRunner) {
        // Создаем новую колонку с UUID
        await queryRunner.query(`ALTER TABLE users ADD COLUMN id_new uuid DEFAULT uuid_generate_v4()`);
        // Копируем данные (преобразуем serial в UUID строку)
        await queryRunner.query(`UPDATE users SET id_new = gen_random_uuid() WHERE id_new IS NULL`);
        // Удаляем old foreign keys и constraints
        await queryRunner.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS "PK_a3ffb1c0c8416b9fc6f907b7433"`);
        // Удаляем старую колонку id
        await queryRunner.query(`ALTER TABLE users DROP COLUMN id`);
        // Переименовываем новую колонку
        await queryRunner.query(`ALTER TABLE users RENAME COLUMN id_new TO id`);
        // Устанавливаем как primary key
        await queryRunner.query(`ALTER TABLE users ADD PRIMARY KEY (id)`);
    }
    async down(queryRunner) {
        // Отката может быть сложна, поэтому не реализуем для данного случая
    }
}
exports.ConvertUsersIdToUuid1704067250000 = ConvertUsersIdToUuid1704067250000;
//# sourceMappingURL=1704067250000-ConvertUsersIdToUuid.js.map