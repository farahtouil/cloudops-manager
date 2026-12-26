import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { AlertRule } from './alert-rule.entity';

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  message: string;

  @Column()
  severity: string;

  @Column({ default: 'OPEN' })
  status: string; // OPEN | ACKNOWLEDGED | RESOLVED

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => AlertRule, (rule) => rule.alerts, {
    onDelete: 'CASCADE',
  })
  alertRule: AlertRule;
}
