// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, Table, TableColumn, TableForeignKey } from 'typeorm';

export class AddSprintFeature1776510000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create sprint_releases table
    await queryRunner.createTable(
      new Table({
        name: 'sprint_releases',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'project_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'company_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'name',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'goal',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true
    );

    // Add foreign keys for sprint_releases
    await queryRunner.createForeignKey(
      'sprint_releases',
      new TableForeignKey({
        columnNames: ['project_id'],
        referencedTableName: 'projects',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'sprint_releases',
      new TableForeignKey({
        columnNames: ['company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    // 2. Create sprint_issues junction table
    await queryRunner.createTable(
      new Table({
        name: 'sprint_issues',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'sprint_release_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'issue_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'status_at_pack',
            type: 'enum',
            enum: ['CLOSED', 'FROZEN', 'DONE', 'REVIEW', 'TEST', 'PROGRESS', 'BACKLOG'],
            isNullable: false,
          },
          {
            name: 'company_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true
    );

    // Add foreign keys for sprint_issues
    await queryRunner.createForeignKey(
      'sprint_issues',
      new TableForeignKey({
        columnNames: ['sprint_release_id'],
        referencedTableName: 'sprint_releases',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'sprint_issues',
      new TableForeignKey({
        columnNames: ['issue_id'],
        referencedTableName: 'issues',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'sprint_issues',
      new TableForeignKey({
        columnNames: ['company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    // 3. Add sprint_name and sprint_goal to projects table
    await queryRunner.addColumn(
      'projects',
      new TableColumn({
        name: 'sprint_name',
        type: 'varchar',
        isNullable: true,
      })
    );

    await queryRunner.addColumn(
      'projects',
      new TableColumn({
        name: 'sprint_goal',
        type: 'text',
        isNullable: true,
      })
    );

    // 4. Add completed_in_sprint to issues table
    await queryRunner.addColumn(
      'issues',
      new TableColumn({
        name: 'completed_in_sprint',
        type: 'boolean',
        default: false,
        isNullable: false,
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop in reverse order
    await queryRunner.dropColumn('issues', 'completed_in_sprint');
    await queryRunner.dropColumn('projects', 'sprint_goal');
    await queryRunner.dropColumn('projects', 'sprint_name');
    await queryRunner.dropTable('sprint_issues');
    await queryRunner.dropTable('sprint_releases');
  }
}
