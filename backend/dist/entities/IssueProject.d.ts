import { Issue } from './Issue';
import { Project } from './Project';
export declare enum IssueLinkType {
    ORIGIN = "ORIGIN",
    ESCALATED = "ESCALATED"
}
export declare class IssueProject {
    id: string;
    issue_id: string;
    project_id: string;
    link_type: IssueLinkType;
    issue: Issue;
    project: Project;
    created_at: Date;
}
//# sourceMappingURL=IssueProject.d.ts.map