export class CreateIssueDTO {
  project_id!: string;
  name!: string;
  due_date!: string; // YYYY-MM-DD
  assignee_id?: string;
}

export class UpdateIssueDTO {
  name?: string;
  due_date?: string;
  assignee_id?: string;
}

export class IssueResponseDTO {
  id!: string;
  project_id!: string;
  name!: string;
  due_date!: string;
  assignee_id?: string;
  created_at!: Date;
  updated_at!: Date;

  constructor(data: any) {
    this.id = data.id;
    this.project_id = data.project_id;
    this.name = data.name;
    this.due_date = data.due_date;
    this.assignee_id = data.assignee_id;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }
}
