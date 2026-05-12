import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { SprintRelease } from './SprintRelease';
import { Issue } from './Issue';
import { Company } from './Company';
import { StatusType, IssueUpdate } from './IssueUpdate';

@Entity('sprint_issues')
export class SprintIssue {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  sprint_release_id!: string;

  @Column({ type: 'uuid' })
  issue_id!: string;

  @Column({ type: 'enum', enum: StatusType })
  status_at_pack!: StatusType;

  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'uuid', nullable: true })
  last_update_id?: string | null;

  @ManyToOne(() => SprintRelease, (sprintRelease) => sprintRelease.sprintIssues)
  @JoinColumn({ name: 'sprint_release_id' })
  sprintRelease!: SprintRelease;

  @ManyToOne(() => Issue)
  @JoinColumn({ name: 'issue_id' })
  issue!: Issue;

  @ManyToOne(() => Company)
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @ManyToOne(() => IssueUpdate, { nullable: true })
  @JoinColumn({ name: 'last_update_id' })
  lastUpdate?: IssueUpdate | null;

  @CreateDateColumn()
  created_at!: Date;
}
