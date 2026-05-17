// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeStatusTypeNullable1741450000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE task_status_updates ALTER COLUMN status_type DROP NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE task_status_updates ALTER COLUMN due_date DROP NOT NULL`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE task_status_updates ALTER COLUMN status_type SET NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE task_status_updates ALTER COLUMN due_date SET NOT NULL`
    );
  }
}
