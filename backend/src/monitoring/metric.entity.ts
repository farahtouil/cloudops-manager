import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Server } from '../servers/server.entity';

@Entity('metrics')
export class Metric {
  @PrimaryGeneratedColumn()
  id: number;

  @Column('float')
  cpuUsage: number;

  @Column('float')
  ramUsage: number;

  @Column({ default: true })
  isUp: boolean;

  @CreateDateColumn()
  timestamp: Date;

  @ManyToOne(() => Server, (server) => server.metrics, {
    onDelete: 'CASCADE',
  })
  server: Server;
}
