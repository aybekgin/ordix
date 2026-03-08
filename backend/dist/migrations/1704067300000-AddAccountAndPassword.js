"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddAccountAndPassword1704067300000 = void 0;
const typeorm_1 = require("typeorm");
class AddAccountAndPassword1704067300000 {
    async up(queryRunner) {
        await queryRunner.addColumn('users', new typeorm_1.TableColumn({
            name: 'account',
            type: 'varchar',
            length: '255',
            isNullable: false,
            isUnique: true,
        }));
        await queryRunner.addColumn('users', new typeorm_1.TableColumn({
            name: 'password',
            type: 'varchar',
            length: '255',
            isNullable: false,
        }));
        // Создаем индекс для account
        await queryRunner.createIndex('users', new typeorm_1.TableIndex({
            columnNames: ['account'],
        }));
    }
    async down(queryRunner) {
        try {
            await queryRunner.dropIndex('users', 'IDX_account');
        }
        catch (e) {
            // Index might not exist
        }
        await queryRunner.dropColumn('users', 'password');
        await queryRunner.dropColumn('users', 'account');
    }
}
exports.AddAccountAndPassword1704067300000 = AddAccountAndPassword1704067300000;
//# sourceMappingURL=1704067300000-AddAccountAndPassword.js.map