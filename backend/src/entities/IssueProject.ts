// SPDX-License-Identifier: AGPL-3.0-only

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
  DELEGATED = 'DELEGATED',
  SHARED = 'SHARED',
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

  @Column({ type: 'integer', default: 0, nullable: true })
  display_order?: number; // Оставляем для обратной совместимости

  @Column({ type: 'bigint', default: 0 })
  rank!: number; // Новое поле для BIGINT ранга (Jira-style)

  @Column({ type: 'integer', nullable: true })
  number?: number | null; // Номер вопроса в рамках проекта

  @CreateDateColumn()
  created_at!: Date;
}
