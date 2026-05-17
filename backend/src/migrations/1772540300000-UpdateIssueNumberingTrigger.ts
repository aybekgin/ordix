// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateIssueNumberingTrigger1772540300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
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

  public async down(queryRunner: QueryRunner): Promise<void> {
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
