// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from 'typeorm';

export class AddCompanyIdToProjects1744895200000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'projects',
      new TableColumn({
        name: 'company_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    await queryRunner.createForeignKey(
      'projects',
      new TableForeignKey({
        columnNames: ['company_id'],
        referencedTableName: 'companies',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      })
    );

    await queryRunner.query(`CREATE INDEX "IDX_projects_company_id" ON "projects" ("company_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('projects');
    const foreignKey = table?.foreignKeys.find((fk) => fk.columnNames.indexOf('company_id') !== -1);
    if (foreignKey) {
      await queryRunner.dropForeignKey('projects', foreignKey);
    }
    await queryRunner.dropColumn('projects', 'company_id');
  }
}
