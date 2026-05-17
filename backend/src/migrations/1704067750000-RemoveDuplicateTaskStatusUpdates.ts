// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveDuplicateTaskStatusUpdates1704067750000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Удаляем дубликаты, оставляя только последнюю запись для каждого issue и даты
    await queryRunner.query(`
      DELETE FROM task_status_updates tsu
      WHERE id NOT IN (
        SELECT DISTINCT ON (issue_id, DATE(created_at)) id
        FROM task_status_updates
        ORDER BY issue_id, DATE(created_at), created_at DESC
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Отката нет - удаленные данные восстановить нельзя
  }
}
