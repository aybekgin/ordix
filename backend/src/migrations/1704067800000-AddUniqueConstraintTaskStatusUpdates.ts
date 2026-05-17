// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUniqueConstraintTaskStatusUpdates1704067800000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем уникальный индекс чтобы не было двух записей для одного issue в один день
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_task_status_unique_per_day
      ON task_status_updates(issue_id, DATE(created_at))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS idx_task_status_unique_per_day`);
  }
}
