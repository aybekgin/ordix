export declare class CreateProjectColumnDTO {
    project_id: string;
    column_date: string;
}
export declare class UpdateProjectColumnDTO {
    is_visible?: boolean;
    position?: number;
}
export declare class ProjectColumnResponseDTO {
    id: string;
    project_id: string;
    column_date: string;
    position: number;
    is_visible: boolean;
    created_at: Date;
    updated_at: Date;
    constructor(data: any);
}
//# sourceMappingURL=ProjectColumnDTO.d.ts.map