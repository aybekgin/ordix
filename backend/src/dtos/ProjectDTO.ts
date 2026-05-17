// SPDX-License-Identifier: AGPL-3.0-only

export class CreateProjectDTO {
  name!: string;
  code?: string;
  description?: string | null;
  parent_id?: string | null;
  company_id?: string;
}

export class UpdateProjectDTO {
  name?: string;
  code?: string;
  description?: string | null;
  parent_id?: string | null;
  company_id?: string;
  sprint_name?: string | null;
  sprint_goal?: string | null;
}

export class ProjectResponseDTO {
  id!: string;
  name!: string;
  code!: string;
  description!: string | null;
  parent_id!: string | null;
  company_id!: string | null;
  sprint_name!: string | null;
  sprint_goal!: string | null;
  created_at!: Date;
  updated_at!: Date;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.code = data.code;
    this.description = data.description || null;
    this.parent_id = data.parent_id || null;
    this.company_id = data.company_id || null;
    this.sprint_name = data.sprint_name || null;
    this.sprint_goal = data.sprint_goal || null;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }
}
