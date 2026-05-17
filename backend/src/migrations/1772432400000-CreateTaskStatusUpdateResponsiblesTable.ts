// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class CreateTaskStatusUpdateResponsiblesTable1772432400000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Удаляем старую JSONB колонку если она есть
    const table = await queryRunner.getTable('task_status_updates');
    if (table && table.findColumnByName('responsibles_data')) {
      await queryRunner.dropColumn('task_status_updates', 'responsibles_data');
    }

    // Создаём junction таблицу
    await queryRunner.createTable(
      new Table({
        name: 'task_status_update_responsibles',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'task_status_update_id',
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
            isNullable: false,
          },
        ],
      }),
      true
    );

    // Добавляем foreign keys
    await queryRunner.createForeignKey(
      'task_status_update_responsibles',
      new TableForeignKey({
        columnNames: ['task_status_update_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'task_status_updates',
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'task_status_update_responsibles',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      })
    );

    // Добавляем индекс для быстрого поиска
    await queryRunner.createIndex(
      'task_status_update_responsibles',
      new TableIndex({
        columnNames: ['task_status_update_id'],
      })
    );

    await queryRunner.createIndex(
      'task_status_update_responsibles',
      new TableIndex({
        columnNames: ['user_id'],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('task_status_update_responsibles', true);
  }
}
