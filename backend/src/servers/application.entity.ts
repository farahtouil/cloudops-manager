import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from './server.entity';
import { Environment } from '../projects/environment.entity';

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  version: string;

  @Column({ default: 'RUNNING' })
  status: string; // RUNNING | STOPPED | ERROR

  @ManyToOne(() => Server, (server) => server.applications, {
    onDelete: 'CASCADE',
  })
  server: Server;

  @ManyToOne(() => Environment, (env) => env.applications, {
    onDelete: 'CASCADE',
  })
  environment: Environment;
}
