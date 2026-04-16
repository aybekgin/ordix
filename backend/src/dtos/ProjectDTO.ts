export class CreateProjectDTO {
  name!: string;
  code?: string;
  manager_id!: string;
  description?: string | null;
  parent_id?: string | null;
  company_id?: string;
}

export class UpdateProjectDTO {
  name?: string;
  code?: string;
  manager_id?: string;
  description?: string | null;
  parent_id?: string | null;
  company_id?: string;
}

export class ProjectResponseDTO {
  id!: string;
  name!: string;
  code!: string;
  description!: string | null;
  manager_id!: string;
  parent_id!: string | null;
  company_id!: string | null;
  created_at!: Date;
  updated_at!: Date;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.code = data.code;
    this.description = data.description || null;
    this.manager_id = data.manager_id;
    this.parent_id = data.parent_id || null;
    this.company_id = data.company_id || null;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }
}
