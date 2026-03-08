import { User } from './User';
import { TaskStatusUpdate } from './TaskStatusUpdate';
import { IssueResponsible } from './IssueResponsible';
import { IssueProject } from './IssueProject';
export declare class Issue {
    id: string;
    name: string;
    due_date: string;
    assignee_id: string | null;
    parent_id: string | null;
    number: number | null;
    assignee: User | null;
    parent: Issue | null;
    children: Issue[];
    statusUpdates: TaskStatusUpdate[];
    responsibles: IssueResponsible[];
    projectLinks: IssueProject[];
    created_at: Date;
    updated_at: Date;
}
//# sourceMappingURL=Issue.d.ts.map