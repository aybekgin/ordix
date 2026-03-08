"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddNumberToIssues1772520000000 = void 0;
const typeorm_1 = require("typeorm");
class AddNumberToIssues1772520000000 {
    async up(queryRunner) {
        // Add number column (nullable initially for existing issues)
        await queryRunner.addColumn('issues', new typeorm_1.TableColumn({
            name: 'number',
            type: 'integer',
            isNullable: true,
            default: null,
        }));
        // Add unique constraint on (project_id, number)
        await queryRunner.query('ALTER TABLE issues ADD CONSTRAINT uk_issues_project_id_number UNIQUE (project_id, number);');
        // Add index for better query performance
        await queryRunner.query('CREATE INDEX idx_issues_project_id_number ON issues(project_id, number);');
    }
    async down(queryRunner) {
        // Drop index
        await queryRunner.query('DROP INDEX IF EXISTS idx_issues_project_id_number;');
        // Drop unique constraint
        await queryRunner.query('ALTER TABLE issues DROP CONSTRAINT IF EXISTS uk_issues_project_id_number;');
        // Drop column
        await queryRunner.dropColumn('issues', 'number');
    }
}
exports.AddNumberToIssues1772520000000 = AddNumberToIssues1772520000000;
//# sourceMappingURL=1772520000000-AddNumberToIssues.js.map