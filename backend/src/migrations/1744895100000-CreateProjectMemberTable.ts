// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateProjectMemberTable1744895100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "project_permission_enum" AS ENUM ('OWNER', 'EDITOR', 'CONTRIBUTOR', 'VIEWER')`);

    await queryRunner.createTable(
      new Table({
        name: 'project_members',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'project_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'permission',
            type: 'project_permission_enum',
            default: "'VIEWER'",
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
      }),
      true
    );

    await queryRunner.createForeignKey(
      'project_members',
      new TableForeignKey({
        columnNames: ['project_id'],
        referencedTableName: 'projects',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'project_members',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_project_member" ON "project_members" ("project_id", "user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_project_members_project_id" ON "project_members" ("project_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_project_members_user_id" ON "project_members" ("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('project_members');
    await queryRunner.query(`DROP TYPE "project_permission_enum"`);
  }
}
