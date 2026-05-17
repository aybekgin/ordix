// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class RemoveProjectIdFromIssues1772540200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the foreign key constraint
    const table = await queryRunner.getTable('issues');
    const foreignKey = table?.foreignKeys.find((fk) => fk.columnNames.indexOf('project_id') !== -1);
    if (foreignKey) {
      await queryRunner.dropForeignKey('issues', foreignKey);
    }

    // Drop the column
    await queryRunner.dropColumn('issues', 'project_id');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Add the column back
    await queryRunner.addColumn(
      'issues',
      new TableColumn({
        name: 'project_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    // Restore the foreign key
    await queryRunner.createForeignKey(
      'issues',
      new TableForeignKey({
        columnNames: ['project_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'projects',
      })
    );
  }
}
