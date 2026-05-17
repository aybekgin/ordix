// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIssueNumberingTrigger1772530000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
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

  public async down(queryRunner: QueryRunner): Promise<void> {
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
