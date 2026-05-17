// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateIssueProjectsTable1772540000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'issue_projects',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            isGenerated: true,
            generationStrategy: 'uuid',
          },
          {
            name: 'issue_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'project_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'link_type',
            type: 'enum',
            enum: ['ORIGIN', 'ESCALATED'],
            default: "'ORIGIN'",
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
        uniques: [
          {
            name: 'UQ_issue_projects_issue_id_project_id',
            columnNames: ['issue_id', 'project_id'],
          },
        ],
      }),
      true
    );

    await queryRunner.createForeignKey(
      'issue_projects',
      new TableForeignKey({
        columnNames: ['issue_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'issues',
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'issue_projects',
      new TableForeignKey({
        columnNames: ['project_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'projects',
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createIndex(
      'issue_projects',
      new TableIndex({
        name: 'IDX_issue_projects_issue_id',
        columnNames: ['issue_id'],
      })
    );

    await queryRunner.createIndex(
      'issue_projects',
      new TableIndex({
        name: 'IDX_issue_projects_project_id',
        columnNames: ['project_id'],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('issue_projects');
  }
}
