// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class AddDisplayOrderToIssueProjects1772540400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'issue_projects',
      new TableColumn({
        name: 'display_order',
        type: 'integer',
        default: 0,
        isNullable: false,
      })
    );

    // Создаём индекс для оптимизации сортировки
    await queryRunner.createIndex(
      'issue_projects',
      new TableIndex({
        name: 'IDX_issue_projects_project_id_display_order',
        columnNames: ['project_id', 'display_order'],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('issue_projects', 'IDX_issue_projects_project_id_display_order');
    await queryRunner.dropColumn('issue_projects', 'display_order');
  }
}
