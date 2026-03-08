"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddIssueNumberingTrigger1772530000000 = void 0;
class AddIssueNumberingTrigger1772530000000 {
    async up(queryRunner) {
        // Create a function that generates the next issue number
        await queryRunner.query(`
      CREATE OR REPLACE FUNCTION generate_issue_number()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.number IS NULL THEN
          NEW.number := (
            SELECT COALESCE(MAX(number), 0) + 1
            FROM issues
            WHERE project_id = NEW.project_id
              AND id != NEW.id
          );
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
        // Drop existing trigger if it exists
        await queryRunner.query(`
      DROP TRIGGER IF EXISTS issue_numbering_trigger ON issues;
    `);
        // Create trigger that fires before insert or update
        await queryRunner.query(`
      CREATE TRIGGER issue_numbering_trigger
      BEFORE INSERT OR UPDATE ON issues
      FOR EACH ROW
      EXECUTE FUNCTION generate_issue_number();
    `);
    }
    async down(queryRunner) {
        // Drop trigger
        await queryRunner.query(`
      DROP TRIGGER IF EXISTS issue_numbering_trigger ON issues;
    `);
        // Drop function
        await queryRunner.query(`
      DROP FUNCTION IF EXISTS generate_issue_number();
    `);
    }
}
exports.AddIssueNumberingTrigger1772530000000 = AddIssueNumberingTrigger1772530000000;
//# sourceMappingURL=1772530000000-AddIssueNumberingTrigger.js.map