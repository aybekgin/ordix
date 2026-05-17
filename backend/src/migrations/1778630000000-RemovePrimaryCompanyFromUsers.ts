// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class RemovePrimaryCompanyFromUsers1778630000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('users');

    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('primary_company_id') !== -1,
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey('users', foreignKey);
    }

    if (table?.findColumnByName('primary_company_id')) {
      await queryRunner.dropColumn('users', 'primary_company_id');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'primary_company_id',
        type: 'uuid',
        isNullable: true,
      }),
    );

    await queryRunner.createForeignKey(
      'users',
      new TableForeignKey({
        columnNames: ['primary_company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );
  }
}
