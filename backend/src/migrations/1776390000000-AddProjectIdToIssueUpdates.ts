// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProjectIdToIssueUpdates1776390000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем колонку project_id в таблицу issue_updates
    await queryRunner.query(`
      ALTER TABLE "issue_updates"
      ADD COLUMN "project_id" uuid
    `);

    // Добавляем комментарий к колонке
    await queryRunner.query(`
      COMMENT ON COLUMN "issue_updates"."project_id" IS 'ID проекта, в котором был создан апдейт'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Удаляем колонку project_id
    await queryRunner.query(`
      ALTER TABLE "issue_updates"
      DROP COLUMN "project_id"
    `);
  }
}
