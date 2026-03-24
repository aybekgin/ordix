"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateIssueNumberingTrigger1772540300000 = void 0;
class UpdateIssueNumberingTrigger1772540300000 {
    async up(queryRunner) {
        // Update the function to not use project_id anymore
        // Since issues can now belong to multiple projects, we just generate a global number
        await queryRunner.query(`
      CREATE OR REPLACE FUNCTION generate_issue_number()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.number IS NULL THEN
          NEW.number := (
            SELECT COALESCE(MAX(number), 0) + 1
            FROM issues
            WHERE id != NEW.id
          );
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    }
    async down(queryRunner) {
        // Revert to old function that uses project_id
        await queryRunner.query(`
      CREATE OR REPLACE FUNCTION generate_issue_number()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.number IS NULL THEN
          NEW.number := (
            SELECT COALESCE(MAX(number), 0) + 1
            FROM issues
            WHERE id != NEW.id
          );
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    }
}
exports.UpdateIssueNumberingTrigger1772540300000 = UpdateIssueNumberingTrigger1772540300000;
//# sourceMappingURL=1772540300000-UpdateIssueNumberingTrigger.js.map