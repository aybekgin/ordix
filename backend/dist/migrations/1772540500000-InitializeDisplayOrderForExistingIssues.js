"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InitializeDisplayOrderForExistingIssues1772540500000 = void 0;
class InitializeDisplayOrderForExistingIssues1772540500000 {
    async up(queryRunner) {
        // Для каждого проекта, присвоить display_order для существующих issue_projects
        // Делаем это по идентификаторам (для гарантии консистентности)
        await queryRunner.query(`
      WITH ranked_issues AS (
        SELECT
          id,
          project_id,
          ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY created_at ASC, id ASC) - 1 as new_order
        FROM issue_projects
      )
      UPDATE issue_projects
      SET display_order = ranked_issues.new_order
      FROM ranked_issues
      WHERE issue_projects.id = ranked_issues.id
    `);
    }
    async down(queryRunner) {
        // Сброс display_order
        await queryRunner.query(`
      UPDATE issue_projects
      SET display_order = 0
    `);
    }
}
exports.InitializeDisplayOrderForExistingIssues1772540500000 = InitializeDisplayOrderForExistingIssues1772540500000;
//# sourceMappingURL=1772540500000-InitializeDisplayOrderForExistingIssues.js.map