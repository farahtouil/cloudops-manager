import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlertRule } from './alerts/alert-rule.entity';
import { Alert } from './alerts/alert.entity';
import { AlertsModule } from './alerts/alerts.module';
import { AuthModule } from './auth/auth.module';
import { Metric } from './monitoring/metric.entity';
import { MonitoringModule } from './monitoring/monitoring.module';
import { Environment } from './projects/environment.entity';
import { Project } from './projects/project.entity';
import { ProjectsModule } from './projects/projects.module';
import { SeedService } from './seed/seed.service';
import { Application } from './servers/application.entity';
import { Server } from './servers/server.entity';
import { ServersModule } from './servers/servers.module';
import { Team } from './users/team.entity';
import { User } from './users/user.entity';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '5432')),
        username: config.get<string>('DB_USERNAME', 'cloudops'),
        password: config.get<string>('DB_PASSWORD', 'cloudops_secret'),
        database: config.get<string>('DB_NAME', 'cloudops_db'),
        entities: [
          User,
          Team,
          Project,
          Environment,
          Server,
          Application,
          Metric,
          AlertRule,
          Alert,
        ],
        synchronize: true,
      }),
    }),
    TypeOrmModule.forFeature([
      User,
      Team,
      Project,
      Environment,
      Server,
      Application,
      Metric,
      AlertRule,
      Alert,
    ]),
    AuthModule,
    UsersModule,
    ProjectsModule,
    ServersModule,
    MonitoringModule,
    AlertsModule,
  ],
  providers: [SeedService],
})
export class AppModule {}
