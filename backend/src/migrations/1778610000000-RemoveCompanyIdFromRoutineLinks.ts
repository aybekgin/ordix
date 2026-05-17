// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class RemoveCompanyIdFromRoutineLinks1778610000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Drop foreign key constraint
    const table = await queryRunner.getTable('routine_issue_links');
    if (table) {
      const foreignKey = table.foreignKeys.find(
        (fk) => fk.columnNames.indexOf('company_id') !== -1
      );
      if (foreignKey) {
        await queryRunner.dropForeignKey('routine_issue_links', foreignKey);
      }
    }

    // 2. Drop company_id column
    await queryRunner.dropColumn('routine_issue_links', 'company_id');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Add company_id column back
    await queryRunner.addColumn(
      'routine_issue_links',
      new TableColumn({
        name: 'company_id',
        type: 'uuid',
        isNullable: false,
      })
    );

    // 2. Add foreign key constraint back
    await queryRunner.createForeignKey(
      'routine_issue_links',
      new TableForeignKey({
        columnNames: ['company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );
  }
}
