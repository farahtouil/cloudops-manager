import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Server } from '../servers/server.entity';
import { AlertRule } from './alert-rule.entity';
import { Alert } from './alert.entity';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';

@Module({
  imports: [TypeOrmModule.forFeature([AlertRule, Alert, Server])],
  controllers: [AlertsController],
  providers: [AlertsService],
  exports: [TypeOrmModule],
})
export class AlertsModule {}
