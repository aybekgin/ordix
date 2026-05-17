// SPDX-License-Identifier: AGPL-3.0-only

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { Issue } from './Issue';
import { User } from './User';
import { Project } from './Project';
import { IssueUpdateResponsible } from './IssueUpdateResponsible';

export enum StatusType {
  CLOSED = 'CLOSED',            // Закрыто
  FROZEN = 'FROZEN',            // Заморожено
  DONE = 'DONE',                // Исполнено
  REVIEW = 'REVIEW',            // На ревью
  TEST = 'TEST',                // На тесте
  PROGRESS = 'PROGRESS',        // В работе
  BACKLOG = 'BACKLOG',          // Бэклог
}

@Entity('issue_updates')
export class IssueUpdate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  issue_id!: string;

  @Column({ type: 'uuid' })
  author_id!: string;

  @Column({ type: 'uuid', nullable: true })
  project_id!: string | null;

  @Column({ type: 'text' })
  comment!: string;

  @Column({ type: 'date', nullable: true })
  due_date!: string | null;

  @Column({ type: 'enum', enum: StatusType, nullable: true })
  status_type!: StatusType | null;

  @ManyToOne(() => Issue, (issue) => issue.updates, { eager: true })
  @JoinColumn({ name: 'issue_id' })
  issue!: Issue;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @ManyToOne(() => Project, { nullable: true })
  @JoinColumn({ name: 'project_id' })
  project?: Project | null;

  @OneToMany(
    () => IssueUpdateResponsible,
    (responsible) => responsible.issueUpdate,
    { cascade: true }
  )
  responsibles?: IssueUpdateResponsible[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
