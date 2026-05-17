// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class AddLastUpdateIdToSprintIssues1776530000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add last_update_id column (nullable)
    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'last_update_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    // 2. Fill last_update_id for existing records
    await queryRunner.query(`
      UPDATE sprint_issues si
      SET last_update_id = (
        SELECT id FROM issue_updates
        WHERE issue_id = si.issue_id
        ORDER BY created_at DESC
        LIMIT 1
      )
    `);

    // 3. Add foreign key to issue_updates
    await queryRunner.createForeignKey(
      'sprint_issues',
      new TableForeignKey({
        columnNames: ['last_update_id'],
        referencedTableName: 'issue_updates',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key first
    const table = await queryRunner.getTable('sprint_issues');
    const foreignKey = table?.foreignKeys.find(fk => fk.columnNames.indexOf('last_update_id') !== -1);
    if (foreignKey) {
      await queryRunner.dropForeignKey('sprint_issues', foreignKey);
    }

    // Drop column
    await queryRunner.dropColumn('sprint_issues', 'last_update_id');
  }
}
