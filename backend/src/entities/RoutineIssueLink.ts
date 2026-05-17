// SPDX-License-Identifier: AGPL-3.0-only

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Issue } from './Issue';

@Entity('routine_issue_links')
export class RoutineIssueLink {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  origin_id!: string;

  @Column({ type: 'uuid' })
  clone_id!: string;

  @ManyToOne(() => Issue)
  @JoinColumn({ name: 'origin_id' })
  origin!: Issue;

  @ManyToOne(() => Issue)
  @JoinColumn({ name: 'clone_id' })
  clone!: Issue;

  @CreateDateColumn()
  created_at!: Date;
}
