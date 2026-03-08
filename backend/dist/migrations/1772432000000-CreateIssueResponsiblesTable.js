"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateIssueResponsiblesTable1772432000000 = void 0;
const typeorm_1 = require("typeorm");
class CreateIssueResponsiblesTable1772432000000 {
    async up(queryRunner) {
        await queryRunner.createTable(new typeorm_1.Table({
            name: 'issue_responsibles',
            columns: [
                {
                    name: 'id',
                    type: 'uuid',
                    isPrimary: true,
                    default: 'uuid_generate_v4()',
                },
                {
                    name: 'issue_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'user_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'created_at',
                    type: 'timestamp',
                    default: 'CURRENT_TIMESTAMP',
                },
            ],
        }), true);
        // Create foreign keys
        await queryRunner.createForeignKey('issue_responsibles', new typeorm_1.TableForeignKey({
            columnNames: ['issue_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'issues',
            onDelete: 'CASCADE',
        }));
        await queryRunner.createForeignKey('issue_responsibles', new typeorm_1.TableForeignKey({
            columnNames: ['user_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
        }));
        // Create unique constraint to prevent duplicates
        await queryRunner.createIndex('issue_responsibles', new typeorm_1.TableIndex({
            columnNames: ['issue_id', 'user_id'],
            isUnique: true,
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropTable('issue_responsibles');
    }
}
exports.CreateIssueResponsiblesTable1772432000000 = CreateIssueResponsiblesTable1772432000000;
//# sourceMappingURL=1772432000000-CreateIssueResponsiblesTable.js.map