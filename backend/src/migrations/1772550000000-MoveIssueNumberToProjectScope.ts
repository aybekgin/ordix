// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class MoveIssueNumberToProjectScope1772550000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add number column to issue_projects table
    await queryRunner.query(`
      ALTER TABLE issue_projects
      ADD COLUMN number INTEGER
    `);

    // Migrate existing numbers from issues to issue_projects
    // For each issue, set the number in its ORIGIN project link
    await queryRunner.query(`
      UPDATE issue_projects ip
      SET number = i.number
      FROM issues i
      WHERE ip.issue_id = i.id
        AND ip.link_type = 'ORIGIN'
        AND i.number IS NOT NULL
    `);

    // Drop old trigger
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS set_issue_number ON issues
    `);

    // Create new trigger function for issue_projects
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION generate_issue_project_number()
      RETURNS TRIGGER AS $$
      BEGIN
        IF NEW.number IS NULL AND NEW.link_type = 'ORIGIN' THEN
          NEW.number := (
            SELECT COALESCE(MAX(number), 0) + 1
            FROM issue_projects
            WHERE project_id = NEW.project_id
              AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
          );
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create trigger on issue_projects
    await queryRunner.query(`
      CREATE TRIGGER set_issue_project_number
      BEFORE INSERT OR UPDATE ON issue_projects
      FOR EACH ROW
      EXECUTE FUNCTION generate_issue_project_number()
    `);

    // Make number column nullable in issues table (deprecated but kept for compatibility)
    await queryRunner.query(`
      ALTER TABLE issues
      ALTER COLUMN number DROP NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop trigger
    await queryRunner.query(`
      DROP TRIGGER IF EXISTS set_issue_project_number ON issue_projects
    `);

    await queryRunner.query(`
      DROP FUNCTION IF EXISTS generate_issue_project_number()
    `);

    // Restore old trigger on issues table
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

    await queryRunner.query(`
      CREATE TRIGGER set_issue_number
      BEFORE INSERT OR UPDATE ON issues
      FOR EACH ROW
      EXECUTE FUNCTION generate_issue_number()
    `);

    // Remove number column from issue_projects
    await queryRunner.query(`
      ALTER TABLE issue_projects
      DROP COLUMN IF EXISTS number
    `);
  }
}
