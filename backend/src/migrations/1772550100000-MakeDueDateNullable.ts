// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeDueDateNullable1772550100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Make due_date nullable in issues table
    await queryRunner.query(`
      ALTER TABLE issues
      ALTER COLUMN due_date DROP NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert: make due_date not nullable (will fail if there are NULL values)
    await queryRunner.query(`
      ALTER TABLE issues
      ALTER COLUMN due_date SET NOT NULL
    `);
  }
}
