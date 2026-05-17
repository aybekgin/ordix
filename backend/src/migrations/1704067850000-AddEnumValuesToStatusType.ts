// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEnumValuesToStatusType1704067850000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Добавляем CLOSED и FROZEN к enum status_type_enum
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'CLOSED'`);
    await queryRunner.query(`ALTER TYPE status_type_enum ADD VALUE 'FROZEN'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL не позволяет удалять значения из enum, поэтому откатить нельзя
    // Нужно вручную пересоздать тип если необходимо откатиться
  }
}
