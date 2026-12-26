import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Team } from '../users/team.entity';
import { Environment } from './environment.entity';
import { Server } from '../servers/server.entity';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ default: '' })
  description: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => Team, (team) => team.projects, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  team: Team | null;

  @OneToMany(() => Environment, (env) => env.project)
  environments: Environment[];

  @OneToMany(() => Server, (server) => server.project)
  servers: Server[];
}
