// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateIssueResponsiblesTable1772432000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'issue_responsibles',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'uuid_generate_v4()',
          },
          {
            name: 'issue_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'issue_responsibles',
      new TableForeignKey({
        columnNames: ['issue_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'issues',
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'issue_responsibles',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );

    // Create unique constraint to prevent duplicates
    await queryRunner.createIndex(
      'issue_responsibles',
      new TableIndex({
        columnNames: ['issue_id', 'user_id'],
        isUnique: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('issue_responsibles');
  }
}
