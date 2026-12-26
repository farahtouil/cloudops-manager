import {
  Column,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Project } from '../projects/project.entity';
import { Application } from './application.entity';
import { Metric } from '../monitoring/metric.entity';
import { AlertRule } from '../alerts/alert-rule.entity';

@Entity('servers')
export class Server {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  provider: string; // AWS, OVH, GCP, Azure...

  @Column()
  region: string;

  @Column('int')
  cpu: number;

  @Column('int')
  ram: number;

  @Column('int')
  storage: number;

  @Column()
  ip: string;

  @Column({ default: 'ONLINE' })
  status: string; // ONLINE | OFFLINE | MAINTENANCE

  @ManyToOne(() => Project, (project) => project.servers, {
    onDelete: 'CASCADE',
  })
  project: Project;

  @OneToMany(() => Application, (app) => app.server)
  applications: Application[];

  @OneToMany(() => Metric, (metric) => metric.server)
  metrics: Metric[];

  @OneToMany(() => AlertRule, (rule) => rule.server)
  alertRules: AlertRule[];
}
