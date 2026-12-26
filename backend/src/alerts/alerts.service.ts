import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Server } from '../servers/server.entity';
import { AlertRule } from './alert-rule.entity';
import { Alert } from './alert.entity';

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(AlertRule)
    private readonly rulesRepo: Repository<AlertRule>,
    @InjectRepository(Alert)
    private readonly alertsRepo: Repository<Alert>,
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
  ) {}

  findAllRules(serverId?: number) {
    const qb = this.rulesRepo
      .createQueryBuilder('rule')
      .leftJoinAndSelect('rule.server', 'server')
      .orderBy('rule.id', 'ASC');

    if (serverId) {
      qb.andWhere('server.id = :serverId', { serverId });
    }
    return qb.getMany();
  }

  async createRule(data: {
    metricType: string;
    threshold: number;
    severity: string;
    serverId: number;
  }) {
    const server = await this.serversRepo.findOne({
      where: { id: data.serverId },
    });
    if (!server) throw new NotFoundException('Server not found');

    const rule = this.rulesRepo.create({
      metricType: data.metricType,
      threshold: data.threshold,
      severity: data.severity,
      server,
    });
    return this.rulesRepo.save(rule);
  }

  async updateRule(
    id: number,
    data: Partial<{
      metricType: string;
      threshold: number;
      severity: string;
    }>,
  ) {
    const rule = await this.rulesRepo.findOne({
      where: { id },
      relations: ['server'],
    });
    if (!rule) throw new NotFoundException('Alert rule not found');

    if (data.metricType !== undefined) rule.metricType = data.metricType;
    if (data.threshold !== undefined) rule.threshold = data.threshold;
    if (data.severity !== undefined) rule.severity = data.severity;

    return this.rulesRepo.save(rule);
  }

  async deleteRule(id: number) {
    const result = await this.rulesRepo.delete(id);
    if (!result.affected) throw new NotFoundException('Alert rule not found');
    return { deleted: true };
  }

  findAllAlerts(filters?: { status?: string; severity?: string }) {
    const qb = this.alertsRepo
      .createQueryBuilder('alert')
      .leftJoinAndSelect('alert.alertRule', 'alertRule')
      .leftJoinAndSelect('alertRule.server', 'server')
      .orderBy('alert.createdAt', 'DESC');

    if (filters?.status) {
      qb.andWhere('alert.status = :status', { status: filters.status });
    }
    if (filters?.severity) {
      qb.andWhere('alert.severity = :severity', { severity: filters.severity });
    }

    return qb.getMany();
  }

  async updateAlertStatus(id: number, status: 'ACKNOWLEDGED' | 'RESOLVED') {
    const alert = await this.alertsRepo.findOne({
      where: { id },
      relations: ['alertRule', 'alertRule.server'],
    });
    if (!alert) throw new NotFoundException('Alert not found');

    alert.status = status;
    return this.alertsRepo.save(alert);
  }
}
