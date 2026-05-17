// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveManagerIdFromProjects1776380000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remove manager_id column from projects table
    // Owner/managers are now tracked via project_members with OWNER permission
    await queryRunner.query(`
      ALTER TABLE "projects"
      DROP COLUMN IF EXISTS "manager_id"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Restore manager_id column if needed (rollback)
    await queryRunner.query(`
      ALTER TABLE "projects"
      ADD COLUMN "manager_id" uuid
    `);

    // Optionally restore foreign key constraint
    await queryRunner.query(`
      ALTER TABLE "projects"
      ADD CONSTRAINT "FK_projects_manager"
      FOREIGN KEY ("manager_id") REFERENCES "users"("id")
      ON DELETE SET NULL
    `);
  }
}
