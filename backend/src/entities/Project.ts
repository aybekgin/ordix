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
import { User } from './User';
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

  @Column({ type: 'uuid' })
  manager_id!: string;

  @Column({ type: 'uuid', nullable: true })
  parent_id!: string | null;

  @Column({ type: 'uuid', nullable: true })
  company_id!: string | null;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'manager_id' })
  manager!: User;

  @ManyToOne(() => Company, (company) => company.projects, { nullable: true })
  @JoinColumn({ name: 'company_id' })
  company!: Company | null;

  @ManyToOne(() => Project, (project) => project.children, { nullable: true })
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
