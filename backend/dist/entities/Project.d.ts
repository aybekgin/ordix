import { User } from './User';
import { Issue } from './Issue';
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
    issues: Issue[];
    created_at: Date;
    updated_at: Date;
}
//# sourceMappingURL=Project.d.ts.map