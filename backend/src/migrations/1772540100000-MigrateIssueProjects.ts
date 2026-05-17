// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class MigrateIssueProjects1772540100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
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

  public async down(queryRunner: QueryRunner): Promise<void> {
    // No need to do anything on rollback - the table will be removed by the previous migration
  }
}
