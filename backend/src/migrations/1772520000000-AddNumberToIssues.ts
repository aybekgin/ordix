// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddNumberToIssues1772520000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add number column (nullable initially for existing issues)
    await queryRunner.addColumn(
      'issues',
      new TableColumn({
        name: 'number',
        type: 'integer',
        isNullable: true,
        default: null,
      }),
    );

    // Add unique constraint on (project_id, number)
    await queryRunner.query(
      'ALTER TABLE issues ADD CONSTRAINT uk_issues_project_id_number UNIQUE (project_id, number);'
    );

    // Add index for better query performance
    await queryRunner.query(
      'CREATE INDEX idx_issues_project_id_number ON issues(project_id, number);'
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query('DROP INDEX IF EXISTS idx_issues_project_id_number;');

    // Drop unique constraint
    await queryRunner.query(
      'ALTER TABLE issues DROP CONSTRAINT IF EXISTS uk_issues_project_id_number;'
    );

    // Drop column
    await queryRunner.dropColumn('issues', 'number');
  }
}
