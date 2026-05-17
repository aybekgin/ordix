// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSprintReleaseStatistics1778582833000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add statistics field to sprint_releases
    await queryRunner.addColumn(
      'sprint_releases',
      new TableColumn({
        name: 'statistics',
        type: 'text',
        isNullable: true,
        comment: 'Format: "completed.total" (e.g., "5.10" means 5 completed out of 10 total)',
      })
    );

    // Backfill statistics for existing sprint releases
    // Calculate from sprint_issues table by counting last_update_id status types
    await queryRunner.query(`
      UPDATE sprint_releases sr
      SET statistics = (
        SELECT
          CONCAT(
            COUNT(*) FILTER (WHERE iu.status_type IN ('CLOSED', 'DONE')),
            '.',
            COUNT(*)
          )
        FROM sprint_issues si
        LEFT JOIN issue_updates iu ON iu.id = si.last_update_id
        WHERE si.sprint_release_id = sr.id
      )
      WHERE sr.statistics IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('sprint_releases', 'statistics');
  }
}
