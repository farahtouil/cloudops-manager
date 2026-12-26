import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { AlertRule } from '../alerts/alert-rule.entity';
import { Alert } from '../alerts/alert.entity';
import { Metric } from '../monitoring/metric.entity';
import { Environment } from '../projects/environment.entity';
import { Project } from '../projects/project.entity';
import { Application } from '../servers/application.entity';
import { Server } from '../servers/server.entity';
import { Team } from '../users/team.entity';
import { Role, User } from '../users/user.entity';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(Team) private readonly teamsRepo: Repository<Team>,
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
    @InjectRepository(Environment)
    private readonly envsRepo: Repository<Environment>,
    @InjectRepository(Server) private readonly serversRepo: Repository<Server>,
    @InjectRepository(Application)
    private readonly appsRepo: Repository<Application>,
    @InjectRepository(AlertRule)
    private readonly rulesRepo: Repository<AlertRule>,
    @InjectRepository(Alert) private readonly alertsRepo: Repository<Alert>,
    @InjectRepository(Metric) private readonly metricsRepo: Repository<Metric>,
  ) {}

  async onApplicationBootstrap() {
    const userCount = await this.usersRepo.count();
    if (userCount > 0) return;

    this.logger.log('Seeding initial CloudOps Manager demo data...');

    const [platformTeam, ecommerceTeam] = await this.teamsRepo.save([
      this.teamsRepo.create({ name: 'Platform Cloud Team' }),
      this.teamsRepo.create({ name: 'E-Commerce Squad' }),
    ]);

    await this.usersRepo.save([
      this.usersRepo.create({
        email: 'admin@cloudops.io',
        password: await bcrypt.hash('admin123', 10),
        fullName: 'Farah Admin',
        role: Role.ADMIN,
        team: platformTeam,
      }),
      this.usersRepo.create({
        email: 'devops@cloudops.io',
        password: await bcrypt.hash('devops123', 10),
        fullName: 'Alex DevOps',
        role: Role.DEVOPS,
        team: ecommerceTeam,
      }),
      this.usersRepo.create({
        email: 'viewer@cloudops.io',
        password: await bcrypt.hash('viewer123', 10),
        fullName: 'Sam Viewer',
        role: Role.VIEWER,
        team: ecommerceTeam,
      }),
    ]);

    const [ecomProject, coreProject] = await this.projectsRepo.save([
      this.projectsRepo.create({
        name: 'Site E-Commerce',
        description: 'Boutique en ligne Next.js + API NestJS sur AWS',
        team: ecommerceTeam,
      }),
      this.projectsRepo.create({
        name: 'Core Cloud Platform',
        description: 'Services partages, passerelle API et supervision',
        team: platformTeam,
      }),
    ]);

    const [ecomDev, ecomStaging, ecomProd, coreProd] = await this.envsRepo.save([
      this.envsRepo.create({
        name: 'E-Commerce Dev',
        type: 'dev',
        project: ecomProject,
      }),
      this.envsRepo.create({
        name: 'E-Commerce Staging',
        type: 'staging',
        project: ecomProject,
      }),
      this.envsRepo.create({
        name: 'E-Commerce Prod',
        type: 'prod',
        project: ecomProject,
      }),
      this.envsRepo.create({
        name: 'Core Prod',
        type: 'prod',
        project: coreProject,
      }),
    ]);

    const [srvAwsProd, srvAwsStaging, srvOvhDev, srvCore] =
      await this.serversRepo.save([
        this.serversRepo.create({
          name: 'aws-ecom-prod-01',
          provider: 'AWS',
          region: 'eu-west-1',
          cpu: 8,
          ram: 32,
          storage: 250,
          ip: '54.171.42.10',
          status: 'ONLINE',
          project: ecomProject,
        }),
        this.serversRepo.create({
          name: 'aws-ecom-stg-01',
          provider: 'AWS',
          region: 'eu-west-1',
          cpu: 4,
          ram: 16,
          storage: 120,
          ip: '54.171.42.24',
          status: 'ONLINE',
          project: ecomProject,
        }),
        this.serversRepo.create({
          name: 'ovh-ecom-dev-01',
          provider: 'OVH',
          region: 'rbx',
          cpu: 2,
          ram: 8,
          storage: 80,
          ip: '51.91.108.15',
          status: 'MAINTENANCE',
          project: ecomProject,
        }),
        this.serversRepo.create({
          name: 'aws-core-gw-01',
          provider: 'AWS',
          region: 'us-east-1',
          cpu: 4,
          ram: 16,
          storage: 160,
          ip: '18.210.77.5',
          status: 'ONLINE',
          project: coreProject,
        }),
      ]);

    await this.appsRepo.save([
      this.appsRepo.create({
        name: 'storefront-next',
        version: '2.4.1',
        status: 'RUNNING',
        server: srvAwsProd,
        environment: ecomProd,
      }),
      this.appsRepo.create({
        name: 'checkout-api',
        version: '1.9.0',
        status: 'RUNNING',
        server: srvAwsProd,
        environment: ecomProd,
      }),
      this.appsRepo.create({
        name: 'catalog-staging',
        version: '2.5.0-rc1',
        status: 'RUNNING',
        server: srvAwsStaging,
        environment: ecomStaging,
      }),
      this.appsRepo.create({
        name: 'payment-sandbox',
        version: '1.0.3',
        status: 'STOPPED',
        server: srvOvhDev,
        environment: ecomDev,
      }),
      this.appsRepo.create({
        name: 'kong-gateway',
        version: '3.6.0',
        status: 'RUNNING',
        server: srvCore,
        environment: coreProd,
      }),
    ]);

    const [cpuRule] = await this.rulesRepo.save([
      this.rulesRepo.create({
        metricType: 'CPU',
        threshold: 80,
        severity: 'CRITICAL',
        server: srvAwsProd,
      }),
      this.rulesRepo.create({
        metricType: 'RAM',
        threshold: 85,
        severity: 'HIGH',
        server: srvAwsProd,
      }),
      this.rulesRepo.create({
        metricType: 'CPU',
        threshold: 85,
        severity: 'MEDIUM',
        server: srvCore,
      }),
    ]);

    await this.alertsRepo.save(
      this.alertsRepo.create({
        alertRule: cpuRule,
        severity: 'CRITICAL',
        status: 'OPEN',
        message: 'CPU usage on aws-ecom-prod-01 reached 88.4% (threshold: 80%)',
      }),
    );

    // Seed 10 historical points per server so charts render right away
    const now = Date.now();
    const metricsToSave: Metric[] = [];
    for (const server of [srvAwsProd, srvAwsStaging, srvOvhDev, srvCore]) {
      for (let i = 9; i >= 0; i--) {
        const cpu =
          server.status === 'MAINTENANCE'
            ? Number((8 + Math.random() * 8).toFixed(1))
            : Number((35 + Math.random() * 52).toFixed(1));
        const ram =
          server.status === 'MAINTENANCE'
            ? Number((18 + Math.random() * 10).toFixed(1))
            : Number((42 + Math.random() * 44).toFixed(1));

        metricsToSave.push(
          this.metricsRepo.create({
            server,
            cpuUsage: cpu,
            ramUsage: ram,
            isUp: true,
            timestamp: new Date(now - i * 15000),
          }),
        );
      }
    }
    await this.metricsRepo.save(metricsToSave);

    this.logger.log('Demo seed complete.');
  }
}
