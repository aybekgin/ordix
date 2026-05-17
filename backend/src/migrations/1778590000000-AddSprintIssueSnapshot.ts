// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, Table, TableForeignKey } from 'typeorm';

export class AddSprintIssueSnapshot1778590000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Create sprint_issue_snapshot_responsibles table
    await queryRunner.createTable(
      new Table({
        name: 'sprint_issue_snapshot_responsibles',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'sprint_issue_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'user_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'name',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'account',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
        ],
        foreignKeys: [
          {
            columnNames: ['sprint_issue_id'],
            referencedTableName: 'sprint_issues',
            referencedColumnNames: ['id'],
            onDelete: 'CASCADE',
          },
        ],
      }),
      true
    );

    // 2. Add snapshot fields to sprint_issues
    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'snapshot_comment',
        type: 'text',
        isNullable: true,
      })
    );

    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'snapshot_status_type',
        type: 'varchar',
        isNullable: true,
      })
    );

    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'snapshot_created_at',
        type: 'timestamp',
        isNullable: true,
      })
    );

    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'snapshot_due_date',
        type: 'timestamp',
        isNullable: true,
      })
    );

    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'snapshot_author_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'snapshot_author_name',
        type: 'varchar',
        length: '255',
        isNullable: true,
      })
    );

    // 3. Backfill snapshot data from last_update_id
    await queryRunner.query(`
      UPDATE sprint_issues si
      SET
        snapshot_comment = iu.comment,
        snapshot_status_type = iu.status_type,
        snapshot_created_at = iu.created_at,
        snapshot_due_date = iu.due_date,
        snapshot_author_id = iu.author_id,
        snapshot_author_name = u.name
      FROM issue_updates iu
      LEFT JOIN users u ON u.id = iu.author_id
      WHERE si.last_update_id = iu.id
    `);

    // 4. Backfill snapshot responsibles
    await queryRunner.query(`
      INSERT INTO sprint_issue_snapshot_responsibles (sprint_issue_id, user_id, name, account)
      SELECT
        si.id,
        iur.user_id,
        u.name,
        u.account
      FROM sprint_issues si
      INNER JOIN issue_update_responsibles iur ON iur.issue_update_id = si.last_update_id
      INNER JOIN users u ON u.id = iur.user_id
      WHERE si.last_update_id IS NOT NULL
    `);

    // 5. Drop last_update_id FK and column
    const table = await queryRunner.getTable('sprint_issues');
    const foreignKey = table?.foreignKeys.find(fk => fk.columnNames.indexOf('last_update_id') !== -1);
    if (foreignKey) {
      await queryRunner.dropForeignKey('sprint_issues', foreignKey);
    }

    await queryRunner.dropColumn('sprint_issues', 'last_update_id');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // 1. Re-add last_update_id column
    await queryRunner.addColumn(
      'sprint_issues',
      new TableColumn({
        name: 'last_update_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    // 2. Drop snapshot fields
    await queryRunner.dropColumn('sprint_issues', 'snapshot_author_name');
    await queryRunner.dropColumn('sprint_issues', 'snapshot_author_id');
    await queryRunner.dropColumn('sprint_issues', 'snapshot_due_date');
    await queryRunner.dropColumn('sprint_issues', 'snapshot_created_at');
    await queryRunner.dropColumn('sprint_issues', 'snapshot_status_type');
    await queryRunner.dropColumn('sprint_issues', 'snapshot_comment');

    // 3. Drop snapshot responsibles table
    await queryRunner.dropTable('sprint_issue_snapshot_responsibles');
  }
}
