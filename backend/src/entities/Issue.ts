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
import { User } from './User';
import { IssueUpdate } from './IssueUpdate';
import { IssueResponsible } from './IssueResponsible';
import { IssueProject } from './IssueProject';

@Entity('issues')
export class Issue {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'date', nullable: true })
  due_date!: string | null;

  @Column({ type: 'uuid', nullable: true })
  assignee_id!: string | null;

  @Column({ type: 'uuid', nullable: true })
  parent_id!: string | null;

  @Column({ type: 'int', nullable: true })
  number!: number | null;

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'assignee_id' })
  assignee!: User | null;

  @ManyToOne(() => Issue, (issue) => issue.children, {
    eager: false,
    onDelete: 'SET NULL'  // When parent deleted, orphan children (set parent_id = null)
  })
  @JoinColumn({ name: 'parent_id' })
  parent!: Issue | null;

  @OneToMany(() => Issue, (issue) => issue.parent)
  children!: Issue[];

  @OneToMany(() => IssueUpdate, (update) => update.issue)
  updates!: IssueUpdate[];

  @OneToMany(() => IssueResponsible, (responsible) => responsible.issue)
  responsibles!: IssueResponsible[];

  @OneToMany(() => IssueProject, (issueProject) => issueProject.issue)
  projectLinks!: IssueProject[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  @Column({ type: 'timestamp', nullable: true })
  deleted_at!: Date | null;

  @Column({ type: 'boolean', default: false })
  is_in_sprint!: boolean;

  @Column({ type: 'boolean', default: false })
  completed_in_sprint!: boolean;

  @Column({ type: 'enum', enum: ['REGULAR', 'BUG', 'ROUTINE'], default: 'REGULAR' })
  issue_type!: 'REGULAR' | 'BUG' | 'ROUTINE';
}
