import { User } from './User';
import { IssueProject } from './IssueProject';
export declare class Project {
    id: string;
    name: string;
    code: string;
    description: string | null;
    manager_id: string;
    parent_id: string | null;
    manager: User;
    parent: Project | null;
    children: Project[];
    issueLinks: IssueProject[];
    created_at: Date;
    updated_at: Date;
}
//# sourceMappingURL=Project.d.ts.map