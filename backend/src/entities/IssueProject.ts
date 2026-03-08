import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
} from 'typeorm';
import { Issue } from './Issue';
import { Project } from './Project';

export enum IssueLinkType {
  ORIGIN = 'ORIGIN',
  ESCALATED = 'ESCALATED',
}

@Entity('issue_projects')
@Unique(['issue_id', 'project_id'])
export class IssueProject {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  issue_id!: string;

  @Column({ type: 'uuid' })
  project_id!: string;

  @Column({
    type: 'enum',
    enum: IssueLinkType,
    default: IssueLinkType.ORIGIN,
  })
  link_type!: IssueLinkType;

  @ManyToOne(() => Issue, (issue) => issue.projectLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'issue_id' })
  issue!: Issue;

  @ManyToOne(() => Project, (project) => project.issueLinks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @CreateDateColumn()
  created_at!: Date;
}
