import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { TaskStatusUpdate } from './TaskStatusUpdate';
import { User } from './User';

@Entity('task_status_update_responsibles')
export class TaskStatusUpdateResponsible {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  task_status_update_id!: string;

  @Column({ type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => TaskStatusUpdate, (update) => update.responsibles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'task_status_update_id' })
  taskStatusUpdate!: TaskStatusUpdate;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn()
  created_at!: Date;
}
