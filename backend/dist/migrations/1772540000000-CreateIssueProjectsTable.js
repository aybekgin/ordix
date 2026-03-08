"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateIssueProjectsTable1772540000000 = void 0;
const typeorm_1 = require("typeorm");
class CreateIssueProjectsTable1772540000000 {
    async up(queryRunner) {
        await queryRunner.createTable(new typeorm_1.Table({
            name: 'issue_projects',
            columns: [
                {
                    name: 'id',
                    type: 'uuid',
                    isPrimary: true,
                    isGenerated: true,
                    generationStrategy: 'uuid',
                },
                {
                    name: 'issue_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'project_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'link_type',
                    type: 'enum',
                    enum: ['ORIGIN', 'ESCALATED'],
                    default: "'ORIGIN'",
                },
                {
                    name: 'created_at',
                    type: 'timestamp',
                    default: 'now()',
                },
            ],
            uniques: [
                {
                    name: 'UQ_issue_projects_issue_id_project_id',
                    columnNames: ['issue_id', 'project_id'],
                },
            ],
        }), true);
        await queryRunner.createForeignKey('issue_projects', new typeorm_1.TableForeignKey({
            columnNames: ['issue_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'issues',
            onDelete: 'CASCADE',
        }));
        await queryRunner.createForeignKey('issue_projects', new typeorm_1.TableForeignKey({
            columnNames: ['project_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'projects',
            onDelete: 'CASCADE',
        }));
        await queryRunner.createIndex('issue_projects', new typeorm_1.TableIndex({
            name: 'IDX_issue_projects_issue_id',
            columnNames: ['issue_id'],
        }));
        await queryRunner.createIndex('issue_projects', new typeorm_1.TableIndex({
            name: 'IDX_issue_projects_project_id',
            columnNames: ['project_id'],
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropTable('issue_projects');
    }
}
exports.CreateIssueProjectsTable1772540000000 = CreateIssueProjectsTable1772540000000;
//# sourceMappingURL=1772540000000-CreateIssueProjectsTable.js.map