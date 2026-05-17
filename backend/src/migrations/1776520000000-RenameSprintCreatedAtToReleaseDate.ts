// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameSprintCreatedAtToReleaseDate1776520000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Rename created_at to release_date in sprint_releases table
    await queryRunner.renameColumn('sprint_releases', 'created_at', 'release_date');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert: rename release_date back to created_at
    await queryRunner.renameColumn('sprint_releases', 'release_date', 'created_at');
  }
}
