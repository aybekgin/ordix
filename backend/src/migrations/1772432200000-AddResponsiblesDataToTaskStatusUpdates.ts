// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddResponsiblesDataToTaskStatusUpdates1772432200000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'task_status_updates',
      new TableColumn({
        name: 'responsibles_data',
        type: 'jsonb',
        isNullable: true,
        default: null,
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('task_status_updates', 'responsibles_data');
  }
}
