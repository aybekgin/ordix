export declare class CreateProjectDTO {
    name: string;
    code?: string;
    manager_id: string;
    description?: string | null;
    parent_id?: string | null;
}
export declare class UpdateProjectDTO {
    name?: string;
    code?: string;
    manager_id?: string;
    description?: string | null;
    parent_id?: string | null;
}
export declare class ProjectResponseDTO {
    id: string;
    name: string;
    code: string;
    description: string | null;
    manager_id: string;
    parent_id: string | null;
    created_at: Date;
    updated_at: Date;
    constructor(data: any);
}
//# sourceMappingURL=ProjectDTO.d.ts.map