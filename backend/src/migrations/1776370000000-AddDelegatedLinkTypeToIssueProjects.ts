// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDelegatedLinkTypeToIssueProjects1776370000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем новое значение DELEGATED в enum link_type
    await queryRunner.query(`
      ALTER TYPE "issue_projects_link_type_enum"
      ADD VALUE IF NOT EXISTS 'DELEGATED'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Удаление значения из enum в PostgreSQL невозможно напрямую
    // Нужно пересоздавать enum, что требует сложной логики
    // Для downgrade можно просто обновить все DELEGATED записи на ORIGIN
    await queryRunner.query(`
      UPDATE "issue_projects"
      SET "link_type" = 'ORIGIN'
      WHERE "link_type" = 'DELEGATED'
    `);

    // Примечание: Само значение 'DELEGATED' останется в enum,
    // но все данные будут конвертированы обратно
    console.warn(
      'Warning: DELEGATED enum value cannot be removed from PostgreSQL enum type. ' +
      'All DELEGATED links have been converted to ORIGIN.'
    );
  }
}
