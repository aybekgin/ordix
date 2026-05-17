// SPDX-License-Identifier: AGPL-3.0-only

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { SprintRelease } from './SprintRelease';
import { Issue } from './Issue';
import { Company } from './Company';
import { StatusType } from './IssueUpdate';
import { SprintIssueSnapshotResponsible } from './SprintIssueSnapshotResponsible';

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

  // Snapshot fields (immutable copy of last update at pack time)
  @Column({ type: 'text', nullable: true })
  snapshot_comment?: string | null;

  @Column({ type: 'varchar', nullable: true })
  snapshot_status_type?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  snapshot_created_at?: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  snapshot_due_date?: Date | null;

  @Column({ type: 'uuid', nullable: true })
  snapshot_author_id?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  snapshot_author_name?: string | null;

  @ManyToOne(() => SprintRelease, (sprintRelease) => sprintRelease.sprintIssues)
  @JoinColumn({ name: 'sprint_release_id' })
  sprintRelease!: SprintRelease;

  @ManyToOne(() => Issue)
  @JoinColumn({ name: 'issue_id' })
  issue!: Issue;

  @ManyToOne(() => Company)
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @OneToMany(() => SprintIssueSnapshotResponsible, (responsible) => responsible.sprintIssue)
  snapshotResponsibles!: SprintIssueSnapshotResponsible[];

  @CreateDateColumn()
  created_at!: Date;
}
