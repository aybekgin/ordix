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
import { TaskStatusUpdateResponsible } from './TaskStatusUpdateResponsible';

export enum StatusType {
  IMPROVEMENT = 'IMPROVEMENT',
  DECLINE = 'DECLINE',
  NORMAL = 'NORMAL',
  CLOSED = 'CLOSED',
  FROZEN = 'FROZEN',
}

@Entity('task_status_updates')
export class TaskStatusUpdate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  issue_id!: string;

  @Column({ type: 'uuid' })
  author_id!: string;

  @Column({ type: 'text' })
  comment!: string;

  @Column({ type: 'enum', enum: StatusType })
  status_type!: StatusType;

  @ManyToOne(() => Issue, (issue) => issue.statusUpdates, { eager: true })
  @JoinColumn({ name: 'issue_id' })
  issue!: Issue;

  @ManyToOne(() => User, { eager: true })
  @JoinColumn({ name: 'author_id' })
  author!: User;

  @OneToMany(
    () => TaskStatusUpdateResponsible,
    (responsible) => responsible.taskStatusUpdate,
    { eager: true, cascade: true }
  )
  responsibles?: TaskStatusUpdateResponsible[];

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
