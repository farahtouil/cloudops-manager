import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Environment } from '../projects/environment.entity';
import { Project } from '../projects/project.entity';
import { Application } from './application.entity';
import { Server } from './server.entity';
import { ServersController } from './servers.controller';
import { ServersService } from './servers.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Server, Application, Project, Environment]),
  ],
  controllers: [ServersController],
  providers: [ServersService],
  exports: [TypeOrmModule],
})
export class ServersModule {}
