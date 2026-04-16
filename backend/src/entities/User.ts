import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Company } from './Company';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  account!: string;

  @Column({ type: 'varchar', length: 255 })
  password!: string;

  @Column({ type: 'uuid', nullable: true })
  primary_company_id!: string | null;

  @ManyToOne(() => Company, { nullable: true })
  @JoinColumn({ name: 'primary_company_id' })
  primaryCompany!: Company | null;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
