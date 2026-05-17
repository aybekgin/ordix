// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveImprovementDeclineStatuses1772541000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Шаг 1: Обновляем все записи с IMPROVEMENT и DECLINE на BACKLOG
    await queryRunner.query(`
      UPDATE task_status_updates
      SET status_type = 'BACKLOG'
      WHERE status_type IN ('IMPROVEMENT', 'DECLINE')
    `);

    // Шаг 2: Создаем временный enum без IMPROVEMENT и DECLINE
    await queryRunner.query(`
      CREATE TYPE status_type_enum_new AS ENUM (
        'CLOSED',
        'FROZEN',
        'DONE',
        'REVIEW',
        'TEST',
        'PROGRESS',
        'BACKLOG'
      )
    `);

    // Шаг 3: Изменяем тип колонки на новый enum
    await queryRunner.query(`
      ALTER TABLE task_status_updates
      ALTER COLUMN status_type TYPE status_type_enum_new
      USING status_type::text::status_type_enum_new
    `);

    // Шаг 4: Удаляем старый enum
    await queryRunner.query(`DROP TYPE status_type_enum`);

    // Шаг 5: Переименовываем новый enum в старое имя
    await queryRunner.query(`ALTER TYPE status_type_enum_new RENAME TO status_type_enum`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Откат: добавляем IMPROVEMENT и DECLINE обратно в enum

    // Шаг 1: Создаем enum с IMPROVEMENT и DECLINE
    await queryRunner.query(`
      CREATE TYPE status_type_enum_old AS ENUM (
        'IMPROVEMENT',
        'DECLINE',
        'CLOSED',
        'FROZEN',
        'DONE',
        'REVIEW',
        'TEST',
        'PROGRESS',
        'BACKLOG'
      )
    `);

    // Шаг 2: Изменяем тип колонки на старый enum
    await queryRunner.query(`
      ALTER TABLE task_status_updates
      ALTER COLUMN status_type TYPE status_type_enum_old
      USING status_type::text::status_type_enum_old
    `);

    // Шаг 3: Удаляем новый enum
    await queryRunner.query(`DROP TYPE status_type_enum`);

    // Шаг 4: Переименовываем старый enum обратно
    await queryRunner.query(`ALTER TYPE status_type_enum_old RENAME TO status_type_enum`);

    // Примечание: откат не восстанавливает исходные IMPROVEMENT и DECLINE статусы
    // так как они были заменены на BACKLOG
  }
}
