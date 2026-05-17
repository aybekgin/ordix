// SPDX-License-Identifier: AGPL-3.0-only

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { IssueUpdate } from './IssueUpdate';
import { User } from './User';

@Entity('issue_update_responsibles')
export class IssueUpdateResponsible {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  issue_update_id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => IssueUpdate, (update) => update.responsibles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'issue_update_id' })
  issueUpdate!: IssueUpdate;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn()
  created_at!: Date;
}
