import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AlertRule } from '../alerts/alert-rule.entity';
import { Alert } from '../alerts/alert.entity';
import { Project } from '../projects/project.entity';
import { Application } from '../servers/application.entity';
import { Server } from '../servers/server.entity';
import { Metric } from './metric.entity';

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);

  constructor(
    @InjectRepository(Metric)
    private readonly metricsRepo: Repository<Metric>,
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
    @InjectRepository(AlertRule)
    private readonly rulesRepo: Repository<AlertRule>,
    @InjectRepository(Alert)
    private readonly alertsRepo: Repository<Alert>,
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
    @InjectRepository(Application)
    private readonly appsRepo: Repository<Application>,
  ) {}

  @Interval(15000)
  async scheduledSimulation() {
    await this.collectSimulatedMetrics();
  }

  async collectSimulatedMetrics() {
    const servers = await this.serversRepo.find({
      relations: ['alertRules'],
    });
    if (servers.length === 0) return [];

    const createdMetrics: Metric[] = [];

    for (const server of servers) {
      const { cpuUsage, ramUsage, isUp } = this.generateValues(server.status);
      const metric = this.metricsRepo.create({
        server,
        cpuUsage,
        ramUsage,
        isUp,
      });
      const savedMetric = await this.metricsRepo.save(metric);
      createdMetrics.push(savedMetric);

      if (isUp && server.alertRules?.length) {
        await this.evaluateAlertRules(server, cpuUsage, ramUsage);
      }
    }

    this.logger.debug(`Simulated metrics for ${servers.length} server(s).`);
    return createdMetrics;
  }

  private generateValues(status: string) {
    if (status === 'OFFLINE') {
      return { cpuUsage: 0, ramUsage: 0, isUp: false };
    }
    if (status === 'MAINTENANCE') {
      return {
        cpuUsage: Number((5 + Math.random() * 12).toFixed(1)),
        ramUsage: Number((15 + Math.random() * 15).toFixed(1)),
        isUp: true,
      };
    }
    // ONLINE servers: realistic load with occasional spikes above 80-90%
    return {
      cpuUsage: Number((22 + Math.random() * 73).toFixed(1)),
      ramUsage: Number((30 + Math.random() * 64).toFixed(1)),
      isUp: true,
    };
  }

  private async evaluateAlertRules(
    server: Server,
    cpuUsage: number,
    ramUsage: number,
  ) {
    for (const rule of server.alertRules) {
      const currentValue = rule.metricType === 'CPU' ? cpuUsage : ramUsage;
      if (currentValue <= rule.threshold) continue;

      const existingOpen = await this.alertsRepo.findOne({
        where: {
          alertRule: { id: rule.id },
          status: 'OPEN',
        },
      });
      if (existingOpen) continue;

      const alert = this.alertsRepo.create({
        alertRule: rule,
        severity: rule.severity,
        status: 'OPEN',
        message: `${rule.metricType} usage on ${server.name} reached ${currentValue}% (threshold: ${rule.threshold}%)`,
      });
      await this.alertsRepo.save(alert);
    }
  }

  async getMetrics(serverId?: number, limit = 30) {
    const qb = this.metricsRepo
      .createQueryBuilder('metric')
      .leftJoinAndSelect('metric.server', 'server')
      .orderBy('metric.timestamp', 'DESC')
      .take(Math.min(limit, 100));

    if (serverId) {
      qb.andWhere('server.id = :serverId', { serverId });
    }

    const rows = await qb.getMany();
    return rows.reverse();
  }

  async getDashboardSummary(projectId?: number) {
    const [projects, servers, applications, alerts] = await Promise.all([
      this.projectsRepo.find(),
      this.serversRepo.find({
        relations: ['project'],
        order: { id: 'ASC' },
      }),
      this.appsRepo.find({ relations: ['server', 'server.project'] }),
      this.alertsRepo.find({
        relations: ['alertRule', 'alertRule.server', 'alertRule.server.project'],
        order: { createdAt: 'DESC' },
      }),
    ]);

    const filteredServers = projectId
      ? servers.filter((s) => s.project?.id === projectId)
      : servers;

    const filteredApps = projectId
      ? applications.filter((a) => a.server?.project?.id === projectId)
      : applications;

    const filteredAlerts = projectId
      ? alerts.filter((al) => al.alertRule?.server?.project?.id === projectId)
      : alerts;

    const serverLatestMetrics = await Promise.all(
      filteredServers.map(async (server) => {
        const latest = await this.metricsRepo.findOne({
          where: { server: { id: server.id } },
          order: { timestamp: 'DESC' },
        });
        return {
          serverId: server.id,
          serverName: server.name,
          provider: server.provider,
          region: server.region,
          status: server.status,
          projectName: server.project?.name ?? 'Unassigned',
          cpuUsage: latest?.cpuUsage ?? 0,
          ramUsage: latest?.ramUsage ?? 0,
          isUp: latest?.isUp ?? server.status !== 'OFFLINE',
          lastUpdated: latest?.timestamp ?? null,
        };
      }),
    );

    const onlineSnapshots = serverLatestMetrics.filter(
      (m) => m.status === 'ONLINE',
    );
    const avgCpu = onlineSnapshots.length
      ? Number(
          (
            onlineSnapshots.reduce((sum, m) => sum + m.cpuUsage, 0) /
            onlineSnapshots.length
          ).toFixed(1),
        )
      : 0;
    const avgRam = onlineSnapshots.length
      ? Number(
          (
            onlineSnapshots.reduce((sum, m) => sum + m.ramUsage, 0) /
            onlineSnapshots.length
          ).toFixed(1),
        )
      : 0;

    return {
      counters: {
        totalProjects: projects.length,
        totalServers: filteredServers.length,
        onlineServers: filteredServers.filter((s) => s.status === 'ONLINE')
          .length,
        offlineServers: filteredServers.filter((s) => s.status === 'OFFLINE')
          .length,
        totalApplications: filteredApps.length,
        runningApplications: filteredApps.filter((a) => a.status === 'RUNNING')
          .length,
        openAlerts: filteredAlerts.filter((a) => a.status === 'OPEN').length,
        acknowledgedAlerts: filteredAlerts.filter(
          (a) => a.status === 'ACKNOWLEDGED',
        ).length,
        avgCpu,
        avgRam,
      },
      serverSnapshots: serverLatestMetrics,
      recentAlerts: filteredAlerts.slice(0, 6),
    };
  }
}
