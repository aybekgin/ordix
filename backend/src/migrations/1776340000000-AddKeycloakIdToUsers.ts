// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddKeycloakIdToUsers1776340000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'users',
      new TableColumn({
        name: 'keycloak_id',
        type: 'varchar',
        length: '255',
        isNullable: true,
        isUnique: true,
      })
    );

    // Create index for faster lookups
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_users_keycloak_id" ON "users" ("keycloak_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_keycloak_id"`);
    await queryRunner.dropColumn('users', 'keycloak_id');
  }
}
