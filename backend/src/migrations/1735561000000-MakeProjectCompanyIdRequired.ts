// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeProjectCompanyIdRequired1735561000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Step 1: Check if there are any projects with company_id = NULL
    const orphanedProjects = await queryRunner.query(`
      SELECT id, name, code FROM projects WHERE company_id IS NULL;
    `);

    if (orphanedProjects.length > 0) {
      console.log(`WARNING: Found ${orphanedProjects.length} projects without company_id`);
      console.log('Orphaned projects:', orphanedProjects);

      // Step 2: Try to assign orphaned projects to a default company
      // First, find the oldest company (likely the main/default company)
      const defaultCompany = await queryRunner.query(`
        SELECT id FROM companies ORDER BY created_at ASC LIMIT 1;
      `);

      if (defaultCompany.length === 0) {
        throw new Error(
          'Cannot make company_id required: No companies exist in the database. ' +
          'Create at least one company before running this migration.'
        );
      }

      const defaultCompanyId = defaultCompany[0].id;

      console.log(`Assigning orphaned projects to default company: ${defaultCompanyId}`);

      // Assign orphaned projects to default company
      await queryRunner.query(`
        UPDATE projects
        SET company_id = $1
        WHERE company_id IS NULL;
      `, [defaultCompanyId]);

      console.log(`Successfully assigned ${orphanedProjects.length} projects to company ${defaultCompanyId}`);
    } else {
      console.log('No orphaned projects found. Proceeding with NOT NULL constraint.');
    }

    // Step 3: Add NOT NULL constraint
    await queryRunner.query(`
      ALTER TABLE projects
      ALTER COLUMN company_id SET NOT NULL;
    `);

    console.log('Successfully added NOT NULL constraint to projects.company_id');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove NOT NULL constraint
    await queryRunner.query(`
      ALTER TABLE projects
      ALTER COLUMN company_id DROP NOT NULL;
    `);

    console.log('Removed NOT NULL constraint from projects.company_id');
  }
}
