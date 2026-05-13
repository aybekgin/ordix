import { AppDataSource } from '../config/database';
import { SprintRelease } from '../entities/SprintRelease';
import { SprintIssue } from '../entities/SprintIssue';
import { SprintIssueSnapshotResponsible } from '../entities/SprintIssueSnapshotResponsible';
import { Issue } from '../entities/Issue';
import { Project } from '../entities/Project';
import { IssueUpdate, StatusType } from '../entities/IssueUpdate';
import { IssueProject, IssueLinkType } from '../entities/IssueProject';
import { IssueResponsible } from '../entities/IssueResponsible';
import { RoutineIssueLink } from '../entities/RoutineIssueLink';

export class SprintService {
  private sprintReleaseRepository = AppDataSource.getRepository(SprintRelease);
  private sprintIssueRepository = AppDataSource.getRepository(SprintIssue);
  private snapshotResponsibleRepository = AppDataSource.getRepository(SprintIssueSnapshotResponsible);
  private issueRepository = AppDataSource.getRepository(Issue);
  private projectRepository = AppDataSource.getRepository(Project);
  private issueUpdateRepository = AppDataSource.getRepository(IssueUpdate);
  private issueProjectRepository = AppDataSource.getRepository(IssueProject);
  private issueResponsibleRepository = AppDataSource.getRepository(IssueResponsible);
  private routineIssueLinkRepository = AppDataSource.getRepository(RoutineIssueLink);

  /**
   * Release sprint - create sprint_release and link issues
   */
  async releaseSprint(projectId: string, userId: string): Promise<SprintRelease> {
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

    // Filter issues that belong to this project (any link type)
    const { IssueLinkType } = await import('../entities/IssueProject');
    const projectIssues = issues.filter((issue) =>
      issue.projectLinks.some((link) => link.project_id === projectId)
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
    let completedCount = 0;
    let totalCount = 0;

    for (const issue of projectIssues) {
      // Get latest update for this issue with author and responsibles
      const latestUpdate = await this.issueUpdateRepository.findOne({
        where: { issue_id: issue.id },
        order: { created_at: 'DESC' },
        relations: ['author', 'responsibles', 'responsibles.user'],
      });

      const statusAtPack = latestUpdate?.status_type || StatusType.BACKLOG;

      // Count statistics based on last update status
      totalCount++;
      if (statusAtPack === StatusType.DONE || statusAtPack === StatusType.CLOSED) {
        completedCount++;
      }

      // Create sprint_issue record with snapshot data
      const sprintIssue = this.sprintIssueRepository.create({
        sprint_release_id: savedSprint.id,
        issue_id: issue.id,
        status_at_pack: statusAtPack,
        company_id: project.company_id,
        // Snapshot fields (immutable copy)
        snapshot_comment: latestUpdate?.comment || null,
        snapshot_status_type: latestUpdate?.status_type || null,
        snapshot_created_at: latestUpdate?.created_at || null,
        snapshot_due_date: latestUpdate?.due_date || null,
        snapshot_author_id: latestUpdate?.author_id || null,
        snapshot_author_name: latestUpdate?.author?.name || null,
      });

      const savedSprintIssue = await this.sprintIssueRepository.save(sprintIssue);

      // Save snapshot responsibles
      if (latestUpdate?.responsibles && latestUpdate.responsibles.length > 0) {
        for (const responsible of latestUpdate.responsibles) {
          const snapshotResponsible = this.snapshotResponsibleRepository.create({
            sprint_issue_id: savedSprintIssue.id,
            user_id: responsible.user_id,
            name: responsible.user.name,
            account: responsible.user.account,
          });
          await this.snapshotResponsibleRepository.save(snapshotResponsible);
        }
      }

      // If status is DONE or CLOSED AND link type is ORIGIN, mark issue as completed_in_sprint
      const hasOriginLink = issue.projectLinks.some(
        (link) => link.project_id === projectId && link.link_type === IssueLinkType.ORIGIN
      );

      if (
        hasOriginLink &&
        (statusAtPack === StatusType.DONE || statusAtPack === StatusType.CLOSED)
      ) {
        issue.completed_in_sprint = true;
        await this.issueRepository.save(issue);

        // If issue is ROUTINE type, clone it for next sprint
        if (issue.issue_type === 'ROUTINE') {
          await this.cloneRoutineIssue(issue, projectId, project.company_id);
        }
      }
    }

    // Save statistics to sprint release
    savedSprint.statistics = `${completedCount}.${totalCount}`;
    await this.sprintReleaseRepository.save(savedSprint);

    // Clear project sprint name and goal
    project.sprint_name = null;
    project.sprint_goal = null;
    await this.projectRepository.save(project);

    return savedSprint;
  }

  /**
   * Get sprint releases for a project with project relation
   */
  async getSprintsByProject(projectId: string): Promise<SprintRelease[]> {
    return this.sprintReleaseRepository.find({
      where: { project_id: projectId },
      relations: ['project'],
      order: { release_date: 'DESC' },
    });
  }

  /**
   * Get sprint issues for a sprint release with full issue data and snapshot responsibles
   */
  async getSprintIssues(sprintReleaseId: string): Promise<SprintIssue[]> {
    const sprintIssues = await this.sprintIssueRepository
      .createQueryBuilder('si')
      .leftJoinAndSelect('si.issue', 'issue')
      .leftJoinAndSelect('si.snapshotResponsibles', 'snapshotResponsibles')
      .leftJoinAndSelect('issue.responsibles', 'responsibles')
      .leftJoinAndSelect('responsibles.user', 'user')
      .leftJoinAndSelect('issue.projectLinks', 'projectLinks')
      .leftJoinAndSelect('projectLinks.project', 'project')
      .where('si.sprint_release_id = :sprint_release_id', { sprint_release_id: sprintReleaseId })
      .getMany();

    return sprintIssues;
  }

  /**
   * Cancel release - restore completed issues and delete sprint release
   */
  async cancelRelease(sprintReleaseId: string, userId: string): Promise<void> {
    // Get sprint release
    const sprintRelease = await this.sprintReleaseRepository.findOne({
      where: { id: sprintReleaseId },
    });

    if (!sprintRelease) {
      throw new Error('Sprint release not found');
    }

    // Get all sprint issues
    const sprintIssues = await this.sprintIssueRepository.find({
      where: { sprint_release_id: sprintReleaseId },
      relations: ['issue'],
    });

    // Restore completed_in_sprint flag for completed issues
    for (const sprintIssue of sprintIssues) {
      if (sprintIssue.status_at_pack === StatusType.DONE ||
          sprintIssue.status_at_pack === StatusType.CLOSED) {
        const issue = await this.issueRepository.findOne({
          where: { id: sprintIssue.issue_id },
        });

        if (issue && issue.completed_in_sprint) {
          issue.completed_in_sprint = false;
          await this.issueRepository.save(issue);
        }
      }
    }

    // Delete sprint_issues records (CASCADE will handle this, but explicit for clarity)
    await this.sprintIssueRepository.delete({ sprint_release_id: sprintReleaseId });

    // Delete sprint_release
    await this.sprintReleaseRepository.delete({ id: sprintReleaseId });
  }

  /**
   * Get sprint release by ID with project info
   */
  async getSprintById(sprintReleaseId: string): Promise<SprintRelease | null> {
    return this.sprintReleaseRepository.findOne({
      where: { id: sprintReleaseId },
      relations: ['project'],
    });
  }

  /**
   * Clone routine issue for next sprint
   * Creates identical copy with ORIGIN link to project where routine was finished
   */
  private async cloneRoutineIssue(
    originIssue: Issue,
    projectId: string,
    companyId: string
  ): Promise<void> {
    // Create clone issue
    const cloneIssue = this.issueRepository.create({
      name: originIssue.name,
      due_date: originIssue.due_date,
      assignee_id: originIssue.assignee_id,
      parent_id: originIssue.parent_id,
      issue_type: 'ROUTINE', // Clone stays routine
      is_in_sprint: true, // Clone starts in sprint
      completed_in_sprint: false,
    });

    const savedClone = await this.issueRepository.save(cloneIssue);

    // Create ORIGIN project link for clone
    const projectLink = this.issueProjectRepository.create({
      issue_id: savedClone.id,
      project_id: projectId,
      link_type: IssueLinkType.ORIGIN,
    });
    await this.issueProjectRepository.save(projectLink);

    // Copy responsibles from origin to clone
    const originResponsibles = await this.issueResponsibleRepository.find({
      where: { issue_id: originIssue.id },
    });

    for (const responsible of originResponsibles) {
      const cloneResponsible = this.issueResponsibleRepository.create({
        issue_id: savedClone.id,
        user_id: responsible.user_id,
      });
      await this.issueResponsibleRepository.save(cloneResponsible);
    }

    // Create routine link between origin and clone
    const routineLink = this.routineIssueLinkRepository.create({
      origin_id: originIssue.id,
      clone_id: savedClone.id,
    });
    await this.routineIssueLinkRepository.save(routineLink);
  }
}
