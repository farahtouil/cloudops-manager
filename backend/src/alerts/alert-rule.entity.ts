import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Server } from '../servers/server.entity';
import { Alert } from './alert.entity';

@Entity('alert_rules')
export class AlertRule {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  metricType: string; // CPU | RAM

  @Column('float')
  threshold: number;

  @Column({ default: 'HIGH' })
  severity: string; // LOW | MEDIUM | HIGH | CRITICAL

  @ManyToOne(() => Server, (server) => server.alertRules, {
    onDelete: 'CASCADE',
  })
  server: Server;

  @OneToMany(() => Alert, (alert) => alert.alertRule)
  alerts: Alert[];
}
