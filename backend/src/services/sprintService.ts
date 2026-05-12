import { AppDataSource } from '../config/database';
import { SprintRelease } from '../entities/SprintRelease';
import { SprintIssue } from '../entities/SprintIssue';
import { Issue } from '../entities/Issue';
import { Project } from '../entities/Project';
import { IssueUpdate, StatusType } from '../entities/IssueUpdate';

export class SprintService {
  private sprintReleaseRepository = AppDataSource.getRepository(SprintRelease);
  private sprintIssueRepository = AppDataSource.getRepository(SprintIssue);
  private issueRepository = AppDataSource.getRepository(Issue);
  private projectRepository = AppDataSource.getRepository(Project);
  private issueUpdateRepository = AppDataSource.getRepository(IssueUpdate);

  /**
   * Pack sprint - create sprint_release and link issues
   */
  async packSprint(projectId: string, userId: string): Promise<SprintRelease> {
    // Get project with sprint name/goal
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    // Get all issues in sprint that are not completed in another sprint
    const issues = await this.issueRepository.find({
      where: {
        is_in_sprint: true,
        completed_in_sprint: false,
      },
      relations: ['projectLinks'],
    });

    // Filter issues that belong to this project with ORIGIN link type
    const { IssueLinkType } = await import('../entities/IssueProject');
    const projectIssues = issues.filter((issue) =>
      issue.projectLinks.some(
        (link) => link.project_id === projectId && link.link_type === IssueLinkType.ORIGIN
      )
    );

    if (projectIssues.length === 0) {
      throw new Error('No issues in sprint to pack');
    }

    // Create sprint_release
    const sprintRelease = this.sprintReleaseRepository.create({
      project_id: projectId,
      company_id: project.company_id,
      name: project.sprint_name,
      goal: project.sprint_goal,
    });

    const savedSprint = await this.sprintReleaseRepository.save(sprintRelease);

    // For each issue, get latest status and create sprint_issue record
    for (const issue of projectIssues) {
      // Get latest update for this issue
      const latestUpdate = await this.issueUpdateRepository.findOne({
        where: { issue_id: issue.id },
        order: { created_at: 'DESC' },
      });

      const statusAtPack = latestUpdate?.status_type || StatusType.BACKLOG;

      // Create sprint_issue record
      const sprintIssue = this.sprintIssueRepository.create({
        sprint_release_id: savedSprint.id,
        issue_id: issue.id,
        status_at_pack: statusAtPack,
        company_id: project.company_id,
      });

      await this.sprintIssueRepository.save(sprintIssue);

      // If status is DONE or CLOSED, mark issue as completed_in_sprint
      if (statusAtPack === StatusType.DONE || statusAtPack === StatusType.CLOSED) {
        issue.completed_in_sprint = true;
        await this.issueRepository.save(issue);
      }
    }

    // Clear project sprint name and goal
    project.sprint_name = null;
    project.sprint_goal = null;
    await this.projectRepository.save(project);

    return savedSprint;
  }

  /**
   * Get sprint releases for a project
   */
  async getSprintsByProject(projectId: string): Promise<SprintRelease[]> {
    return this.sprintReleaseRepository.find({
      where: { project_id: projectId },
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Get sprint issues for a sprint release
   */
  async getSprintIssues(sprintReleaseId: string): Promise<SprintIssue[]> {
    return this.sprintIssueRepository.find({
      where: { sprint_release_id: sprintReleaseId },
      relations: ['issue'],
    });
  }
}
