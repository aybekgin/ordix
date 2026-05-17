// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateCompanyUserTable1744895000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "company_role_enum" AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER')`);

    await queryRunner.createTable(
      new Table({
        name: 'company_users',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'company_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'role',
            type: 'company_role_enum',
            default: "'MEMBER'",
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
      'company_users',
      new TableForeignKey({
        columnNames: ['company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.createForeignKey(
      'company_users',
      new TableForeignKey({
        columnNames: ['user_id'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      })
    );

    await queryRunner.query(`CREATE UNIQUE INDEX "UQ_company_user" ON "company_users" ("company_id", "user_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_company_users_company_id" ON "company_users" ("company_id")`);
    await queryRunner.query(`CREATE INDEX "IDX_company_users_user_id" ON "company_users" ("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('company_users');
    await queryRunner.query(`DROP TYPE "company_role_enum"`);
  }
}
