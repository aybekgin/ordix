"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MigrateIssueProjects1772540100000 = void 0;
class MigrateIssueProjects1772540100000 {
    async up(queryRunner) {
        // Copy existing data from issues to issue_projects with ORIGIN link type
        await queryRunner.query(`
      INSERT INTO issue_projects (id, issue_id, project_id, link_type, created_at)
      SELECT
        gen_random_uuid(),
        id,
        project_id,
        'ORIGIN',
        NOW()
      FROM issues
      WHERE project_id IS NOT NULL
    `);
    }
    async down(queryRunner) {
        // No need to do anything on rollback - the table will be removed by the previous migration
    }
}
exports.MigrateIssueProjects1772540100000 = MigrateIssueProjects1772540100000;
//# sourceMappingURL=1772540100000-MigrateIssueProjects.js.map