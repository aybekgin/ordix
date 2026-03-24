export declare class CreateIssueDTO {
    project_id: string;
    name: string;
    due_date: string;
    assignee_id?: string;
    parent_id?: string;
    insert_after_id?: string;
}
export declare class UpdateIssueDTO {
    name?: string;
    due_date?: string;
    assignee_id?: string;
    parent_id?: string | null;
    author_id?: string;
    create_status_update?: boolean;
}
export declare class IssueResponseDTO {
    id: string;
    name: string;
    due_date: string;
    assignee_id?: string;
    parent_id?: string | null;
    number?: number | null;
    created_at: Date;
    updated_at: Date;
    constructor(data: any);
}
//# sourceMappingURL=IssueDTO.d.ts.map