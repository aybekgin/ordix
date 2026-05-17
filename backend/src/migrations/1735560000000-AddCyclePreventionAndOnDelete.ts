// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCyclePreventionAndOnDelete1735560000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add cycle prevention function for issues
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION prevent_issue_circular_reference()
      RETURNS TRIGGER AS $$
      DECLARE
        current_parent_id UUID;
        visited_ids UUID[];
        max_depth INT := 100;
        depth INT := 0;
      BEGIN
        -- If parent_id is NULL, no cycle possible
        IF NEW.parent_id IS NULL THEN
          RETURN NEW;
        END IF;

        -- Cannot set parent to self
        IF NEW.parent_id = NEW.id THEN
          RAISE EXCEPTION 'Issue cannot be its own parent';
        END IF;

        -- Check for cycles by traversing up the hierarchy
        current_parent_id := NEW.parent_id;
        visited_ids := ARRAY[NEW.id];

        WHILE current_parent_id IS NOT NULL AND depth < max_depth LOOP
          -- If we encounter the current issue, we have a cycle
          IF current_parent_id = NEW.id THEN
            RAISE EXCEPTION 'Circular reference detected: Issue % cannot have ancestor % as parent', NEW.id, NEW.parent_id;
          END IF;

          -- If we've seen this ID before, we have a cycle in the existing data
          IF current_parent_id = ANY(visited_ids) THEN
            RAISE EXCEPTION 'Circular reference detected in existing hierarchy';
          END IF;

          visited_ids := array_append(visited_ids, current_parent_id);

          -- Move to next parent
          SELECT parent_id INTO current_parent_id
          FROM issues
          WHERE id = current_parent_id;

          depth := depth + 1;
        END LOOP;

        -- Safeguard against infinite loops
        IF depth >= max_depth THEN
          RAISE EXCEPTION 'Issue hierarchy too deep (max % levels)', max_depth;
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Add trigger for issues
    await queryRunner.query(`
      CREATE TRIGGER check_issue_hierarchy
        BEFORE INSERT OR UPDATE OF parent_id ON issues
        FOR EACH ROW
        EXECUTE FUNCTION prevent_issue_circular_reference();
    `);

    // Add cycle prevention function for projects
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION prevent_project_circular_reference()
      RETURNS TRIGGER AS $$
      DECLARE
        current_parent_id UUID;
        visited_ids UUID[];
        max_depth INT := 50;
        depth INT := 0;
      BEGIN
        -- If parent_id is NULL, no cycle possible
        IF NEW.parent_id IS NULL THEN
          RETURN NEW;
        END IF;

        -- Cannot set parent to self
        IF NEW.parent_id = NEW.id THEN
          RAISE EXCEPTION 'Project cannot be its own parent';
        END IF;

        -- Check for cycles by traversing up the hierarchy
        current_parent_id := NEW.parent_id;
        visited_ids := ARRAY[NEW.id];

        WHILE current_parent_id IS NOT NULL AND depth < max_depth LOOP
          -- If we encounter the current project, we have a cycle
          IF current_parent_id = NEW.id THEN
            RAISE EXCEPTION 'Circular reference detected: Project % cannot have ancestor % as parent', NEW.id, NEW.parent_id;
          END IF;

          -- If we've seen this ID before, we have a cycle in the existing data
          IF current_parent_id = ANY(visited_ids) THEN
            RAISE EXCEPTION 'Circular reference detected in existing hierarchy';
          END IF;

          visited_ids := array_append(visited_ids, current_parent_id);

          -- Move to next parent
          SELECT parent_id INTO current_parent_id
          FROM projects
          WHERE id = current_parent_id;

          depth := depth + 1;
        END LOOP;

        -- Safeguard against infinite loops
        IF depth >= max_depth THEN
          RAISE EXCEPTION 'Project hierarchy too deep (max % levels)', max_depth;
        END IF;

        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Add trigger for projects
    await queryRunner.query(`
      CREATE TRIGGER check_project_hierarchy
        BEFORE INSERT OR UPDATE OF parent_id ON projects
        FOR EACH ROW
        EXECUTE FUNCTION prevent_project_circular_reference();
    `);

    // Update foreign key constraints to add ON DELETE SET NULL
    // First drop existing constraints
    await queryRunner.query(`
      ALTER TABLE issues
      DROP CONSTRAINT IF EXISTS FK_issues_parent_id;
    `);

    await queryRunner.query(`
      ALTER TABLE projects
      DROP CONSTRAINT IF EXISTS FK_projects_parent_id;
    `);

    // Re-add with ON DELETE SET NULL
    await queryRunner.query(`
      ALTER TABLE issues
      ADD CONSTRAINT FK_issues_parent_id
      FOREIGN KEY (parent_id) REFERENCES issues(id)
      ON DELETE SET NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE projects
      ADD CONSTRAINT FK_projects_parent_id
      FOREIGN KEY (parent_id) REFERENCES projects(id)
      ON DELETE SET NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove triggers
    await queryRunner.query(`DROP TRIGGER IF EXISTS check_issue_hierarchy ON issues;`);
    await queryRunner.query(`DROP TRIGGER IF EXISTS check_project_hierarchy ON projects;`);

    // Remove functions
    await queryRunner.query(`DROP FUNCTION IF EXISTS prevent_issue_circular_reference();`);
    await queryRunner.query(`DROP FUNCTION IF EXISTS prevent_project_circular_reference();`);

    // Restore original foreign keys (without ON DELETE)
    await queryRunner.query(`
      ALTER TABLE issues
      DROP CONSTRAINT IF EXISTS FK_issues_parent_id;
    `);

    await queryRunner.query(`
      ALTER TABLE projects
      DROP CONSTRAINT IF EXISTS FK_projects_parent_id;
    `);

    await queryRunner.query(`
      ALTER TABLE issues
      ADD CONSTRAINT FK_issues_parent_id
      FOREIGN KEY (parent_id) REFERENCES issues(id);
    `);

    await queryRunner.query(`
      ALTER TABLE projects
      ADD CONSTRAINT FK_projects_parent_id
      FOREIGN KEY (parent_id) REFERENCES projects(id);
    `);
  }
}
