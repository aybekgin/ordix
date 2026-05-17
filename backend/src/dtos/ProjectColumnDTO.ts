// SPDX-License-Identifier: AGPL-3.0-only

export class CreateProjectColumnDTO {
  project_id!: string;
  column_date!: string; // YYYY-MM-DD format
}

export class UpdateProjectColumnDTO {
  is_visible?: boolean;
  position?: number;
}

export class ProjectColumnResponseDTO {
  id!: string;
  project_id!: string;
  column_date!: string;
  position!: number;
  is_visible!: boolean;
  created_at!: Date;
  updated_at!: Date;

  constructor(data: any) {
    this.id = data.id;
    this.project_id = data.project_id;
    this.column_date = data.column_date;
    this.position = data.position;
    this.is_visible = data.is_visible;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }
}
