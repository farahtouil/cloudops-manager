import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from '../alerts/alert-rule.entity';
import { Alert } from '../alerts/alert.entity';
import { Project } from '../projects/project.entity';
import { Application } from '../servers/application.entity';
import { Server } from '../servers/server.entity';
import { Metric } from './metric.entity';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Metric,
      Server,
      AlertRule,
      Alert,
      Project,
      Application,
    ]),
  ],
  controllers: [MonitoringController],
  providers: [MonitoringService],
  exports: [MonitoringService],
})
export class MonitoringModule {}
