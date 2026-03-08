import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Project } from './Project';
import { User } from './User';
import { TaskStatusUpdate } from './TaskStatusUpdate';
import { IssueResponsible } from './IssueResponsible';

@Entity('issues')
export class Issue {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  project_id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'date' })
  due_date!: string;

  @Column({ type: 'uuid', nullable: true })
  assignee_id!: string | null;

  @Column({ type: 'uuid', nullable: true })
  parent_id!: string | null;

  @Column({ type: 'int', nullable: true })
  number!: number | null;

  @ManyToOne(() => Project, (project) => project.issues, { eager: true })
  @JoinColumn({ name: 'project_id' })
  project!: Project;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'assignee_id' })
  assignee!: User | null;

  @ManyToOne(() => Issue, (issue) => issue.children, { eager: false })
  @JoinColumn({ name: 'parent_id' })
  parent!: Issue | null;

  @OneToMany(() => Issue, (issue) => issue.parent)
  children!: Issue[];

  @OneToMany(() => TaskStatusUpdate, (status) => status.issue)
  statusUpdates!: TaskStatusUpdate[];

  @OneToMany(() => IssueResponsible, (responsible) => responsible.issue)
  responsibles!: IssueResponsible[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
