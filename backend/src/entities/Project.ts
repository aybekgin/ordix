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
import { IssueProject } from './IssueProject';
import { Company } from './Company';
import { ProjectMember } from './ProjectMember';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 50, unique: true })
  code!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'uuid', nullable: true })
  parent_id!: string | null;

  @Column({ type: 'uuid', nullable: false })
  company_id!: string;

  @Column({ type: 'varchar', nullable: true })
  sprint_name!: string | null;

  @Column({ type: 'text', nullable: true })
  sprint_goal!: string | null;

  @ManyToOne(() => Company, (company) => company.projects, { nullable: false })
  @JoinColumn({ name: 'company_id' })
  company!: Company;

  @ManyToOne(() => Project, (project) => project.children, {
    nullable: true,
    onDelete: 'SET NULL'  // When parent deleted, orphan children (set parent_id = null)
  })
  @JoinColumn({ name: 'parent_id' })
  parent!: Project | null;

  @OneToMany(() => Project, (project) => project.parent)
  children!: Project[];

  @OneToMany(() => IssueProject, (issueProject) => issueProject.project)
  issueLinks!: IssueProject[];

  @OneToMany(() => ProjectMember, (projectMember) => projectMember.project)
  members!: ProjectMember[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
