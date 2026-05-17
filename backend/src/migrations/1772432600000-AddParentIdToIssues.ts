// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class AddParentIdToIssues1772432600000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add parent_id column
    await queryRunner.addColumn(
      'issues',
      new TableColumn({
        name: 'parent_id',
        type: 'uuid',
        isNullable: true,
        default: null,
      }),
    );

    // Add index for better query performance
    await queryRunner.query('CREATE INDEX idx_issues_parent_id ON issues(parent_id);');

    // Add foreign key constraint with RESTRICT to prevent deletion of parent with children
    await queryRunner.createForeignKey(
      'issues',
      new TableForeignKey({
        columnNames: ['parent_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'issues',
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraint
    const table = await queryRunner.getTable('issues');
    const foreignKey = table!.foreignKeys.find((fk) => fk.columnNames.includes('parent_id'));
    if (foreignKey) {
      await queryRunner.dropForeignKey('issues', foreignKey);
    }

    // Drop index
    await queryRunner.query('DROP INDEX IF EXISTS idx_issues_parent_id;');

    // Drop column
    await queryRunner.dropColumn('issues', 'parent_id');
  }
}
