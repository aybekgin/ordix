// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDefaultCompanyAndPermissions1744895300000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const testUserResult = await queryRunner.query(`SELECT id FROM users WHERE account = 'testuser' LIMIT 1`);

    let creatorUserId: string;

    if (testUserResult.length > 0) {
      creatorUserId = testUserResult[0].id;
    } else {
      const firstUserResult = await queryRunner.query(`SELECT id FROM users ORDER BY created_at ASC LIMIT 1`);
      if (firstUserResult.length === 0) {
        console.log('No users found. Skipping default company creation.');
        return;
      }
      creatorUserId = firstUserResult[0].id;
      console.log(`User 'testuser' not found. Using first user (${creatorUserId}) as company creator.`);
    }

    const defaultCompanyResult = await queryRunner.query(
      `INSERT INTO companies (name, slug, created_by) VALUES ('Default Company', 'default-company', $1) RETURNING id`,
      [creatorUserId]
    );

    const defaultCompanyId = defaultCompanyResult[0].id;
    console.log(`Created default company with ID: ${defaultCompanyId}`);

    await queryRunner.query(`INSERT INTO company_users (company_id, user_id, role) VALUES ($1, $2, 'OWNER')`, [
      defaultCompanyId,
      creatorUserId,
    ]);

    await queryRunner.query(`INSERT INTO company_users (company_id, user_id, role) SELECT $1, id, 'MEMBER' FROM users WHERE id != $2`, [
      defaultCompanyId,
      creatorUserId,
    ]);

    const memberCount = await queryRunner.query(`SELECT COUNT(*) as count FROM company_users WHERE company_id = $1`, [
      defaultCompanyId,
    ]);
    console.log(`Added ${memberCount[0].count} users to default company`);

    await queryRunner.query(`UPDATE projects SET company_id = $1`, [defaultCompanyId]);

    const projectCount = await queryRunner.query(`SELECT COUNT(*) as count FROM projects WHERE company_id = $1`, [
      defaultCompanyId,
    ]);
    console.log(`Assigned ${projectCount[0].count} projects to default company`);

    await queryRunner.query(
      `INSERT INTO project_members (project_id, user_id, permission) SELECT id, manager_id, 'OWNER' FROM projects WHERE manager_id IS NOT NULL ON CONFLICT (project_id, user_id) DO NOTHING`
    );

    const projectMemberCount = await queryRunner.query(`SELECT COUNT(*) as count FROM project_members`);
    console.log(`Created ${projectMemberCount[0].count} project member records for project managers`);

    console.log('✅ Default company and permissions migration completed successfully');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE projects SET company_id = NULL`);
    await queryRunner.query(`DELETE FROM project_members`);
    await queryRunner.query(`DELETE FROM company_users`);
    await queryRunner.query(`DELETE FROM companies WHERE slug = 'default-company'`);
    console.log('⏮️  Reverted default company and permissions migration');
  }
}
