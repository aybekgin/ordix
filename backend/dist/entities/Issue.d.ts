import { Project } from './Project';
import { User } from './User';
import { TaskStatusUpdate } from './TaskStatusUpdate';
import { IssueResponsible } from './IssueResponsible';
export declare class Issue {
    id: string;
    project_id: string;
    name: string;
    due_date: string;
    assignee_id: string | null;
    parent_id: string | null;
    number: number | null;
    project: Project;
    assignee: User | null;
    parent: Issue | null;
    children: Issue[];
    statusUpdates: TaskStatusUpdate[];
    responsibles: IssueResponsible[];
    created_at: Date;
    updated_at: Date;
}
//# sourceMappingURL=Issue.d.ts.map