// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeletedAtToIssues1776400000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем колонку deleted_at в таблицу issues
    await queryRunner.query(`
      ALTER TABLE "issues"
      ADD COLUMN "deleted_at" timestamp
    `);

    // Добавляем комментарий к колонке
    await queryRunner.query(`
      COMMENT ON COLUMN "issues"."deleted_at" IS 'Время логического удаления вопроса'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Удаляем колонку deleted_at
    await queryRunner.query(`
      ALTER TABLE "issues"
      DROP COLUMN "deleted_at"
    `);
  }
}
