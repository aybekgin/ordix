// SPDX-License-Identifier: AGPL-3.0-only

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { SprintIssue } from './SprintIssue';

@Entity('sprint_issue_snapshot_responsibles')
export class SprintIssueSnapshotResponsible {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  sprint_issue_id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  account!: string;

  @ManyToOne(() => SprintIssue, (sprintIssue) => sprintIssue.snapshotResponsibles)
  @JoinColumn({ name: 'sprint_issue_id' })
  sprintIssue!: SprintIssue;
}
