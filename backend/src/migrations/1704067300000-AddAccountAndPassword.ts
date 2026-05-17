// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class AddAccountAndPassword1704067300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'account',
        type: 'varchar',
        length: '255',
        isNullable: false,
        isUnique: true,
      }),
    );

    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'password',
        type: 'varchar',
        length: '255',
        isNullable: false,
      }),
    );

    // Создаем индекс для account
    await queryRunner.createIndex(
      'users',
      new TableIndex({
        columnNames: ['account'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    try {
      await queryRunner.dropIndex('users', 'IDX_account');
    } catch (e) {
      // Index might not exist
    }
    await queryRunner.dropColumn('users', 'password');
    await queryRunner.dropColumn('users', 'account');
  }
}
