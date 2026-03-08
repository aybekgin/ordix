export declare class CreateTaskDTO {
    project_id: string;
    name: string;
    due_date: string;
    assignee_id?: string;
}
export declare class UpdateTaskDTO {
    name?: string;
    due_date?: string;
    assignee_id?: string;
}
export declare class TaskResponseDTO {
    id: string;
    project_id: string;
    name: string;
    due_date: string;
    assignee_id?: string;
    created_at: Date;
    updated_at: Date;
    constructor(data: any);
}
//# sourceMappingURL=TaskDTO.d.ts.map