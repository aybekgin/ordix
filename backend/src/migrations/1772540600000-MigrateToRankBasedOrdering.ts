// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from 'typeorm';

export class MigrateToRankBasedOrdering1772540600000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем новую колонку rank (BIGINT)
    await queryRunner.addColumn(
      'issue_projects',
      new TableColumn({
        name: 'rank',
        type: 'bigint',
        isNullable: true, // Сначала nullable для существующих записей
      })
    );

    // Инициализируем rank для существующих записей
    // Для каждого проекта назначаем ранг с шагом 1,000,000,000
    await queryRunner.query(`
      WITH ranked_issues AS (
        SELECT
          id,
          project_id,
          ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY created_at ASC, id ASC) - 1 as row_num
        FROM issue_projects
      )
      UPDATE issue_projects
      SET rank = (ranked_issues.row_num * 1000000000)::bigint
      FROM ranked_issues
      WHERE issue_projects.id = ranked_issues.id
    `);

    // Делаем rank NOT NULL
    await queryRunner.changeColumn(
      'issue_projects',
      'rank',
      new TableColumn({
        name: 'rank',
        type: 'bigint',
        isNullable: false,
        default: 0,
      })
    );

    // Создаём индекс для быстрого поиска по проекту и рангу
    await queryRunner.createIndex(
      'issue_projects',
      new TableIndex({
        name: 'IDX_issue_projects_project_id_rank',
        columnNames: ['project_id', 'rank'],
      })
    );

    // Опционально: удаляем старую колонку display_order
    // Или можно оставить для обратной совместимости
    // await queryRunner.dropColumn('issue_projects', 'display_order');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Удаляем индекс
    await queryRunner.dropIndex('issue_projects', 'IDX_issue_projects_project_id_rank');

    // Восстанавливаем display_order из rank
    await queryRunner.query(`
      UPDATE issue_projects
      SET display_order = (
        ROW_NUMBER() OVER (PARTITION BY project_id ORDER BY rank ASC) - 1
      )
    `);

    // Удаляем rank колонку
    await queryRunner.dropColumn('issue_projects', 'rank');
  }
}
