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
import { Project } from './Project';
import { Company } from './Company';
import { SprintIssue } from './SprintIssue';

@Entity('sprint_releases')
export class SprintRelease {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  project_id!: string;

  @Column({ type: 'uuid' })
  company_id!: string;

  @Column({ type: 'varchar', nullable: true })
  name!: string | null;

  @Column({ type: 'text', nullable: true })
  goal!: string | null;

  @ManyToOne(() => Project)
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @ManyToOne(() => Company)
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @OneToMany(() => SprintIssue, (sprintIssue) => sprintIssue.sprintRelease)
  sprintIssues?: SprintIssue[];

  @Column({ type: 'text', nullable: true })
  statistics!: string | null; // Format: "completed.total" (e.g., "5.10")

  @CreateDateColumn()
  release_date!: Date;
}
