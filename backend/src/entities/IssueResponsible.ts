// SPDX-License-Identifier: AGPL-3.0-only

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Issue } from './Issue';
import { User } from './User';

@Entity('issue_responsibles')
@Unique(['issue_id', 'user_id'])
export class IssueResponsible {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  issue_id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => Issue)
  @JoinColumn({ name: 'issue_id' })
  issue!: Issue;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn()
  created_at!: Date;
}
