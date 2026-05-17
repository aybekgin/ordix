// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, Table } from 'typeorm';

export class AddIssueTypeAndRoutineLinks1778600000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create issue_type enum
    await queryRunner.query(`
      CREATE TYPE "issue_type_enum" AS ENUM ('REGULAR', 'BUG', 'ROUTINE')
    `);

    // 2. Add issue_type column to issues table
    await queryRunner.addColumn(
      'issues',
      new TableColumn({
        name: 'issue_type',
        type: 'enum',
        enum: ['REGULAR', 'BUG', 'ROUTINE'],
        default: "'REGULAR'",
        isNullable: false,
      })
    );

    // 3. Create routine_issue_links table
    await queryRunner.createTable(
      new Table({
        name: 'routine_issue_links',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'origin_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'clone_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['origin_id'],
            referencedTableName: 'issues',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['clone_id'],
            referencedTableName: 'issues',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Drop routine_issue_links table
    await queryRunner.dropTable('routine_issue_links');

    // 2. Drop issue_type column
    await queryRunner.dropColumn('issues', 'issue_type');

    // 3. Drop enum type
    await queryRunner.query(`DROP TYPE "issue_type_enum"`);
  }
}
