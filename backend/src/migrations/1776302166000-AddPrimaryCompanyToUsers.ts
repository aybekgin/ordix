// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class AddPrimaryCompanyToUsers1776302166000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add primary_company_id column
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'primary_company_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    // Add foreign key constraint
    await queryRunner.createForeignKey(
      'users',
      new TableForeignKey({
        columnNames: ['primary_company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Get foreign key
    const table = await queryRunner.getTable('users');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('primary_company_id') !== -1
    );

    // Drop foreign key
    if (foreignKey) {
      await queryRunner.dropForeignKey('users', foreignKey);
    }

    // Drop column
    await queryRunner.dropColumn('users', 'primary_company_id');
  }
}
