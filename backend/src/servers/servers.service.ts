import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Environment } from '../projects/environment.entity';
import { Project } from '../projects/project.entity';
import { Application } from './application.entity';
import { Server } from './server.entity';

@Injectable()
export class ServersService {
  constructor(
    @InjectRepository(Server)
    private readonly serversRepo: Repository<Server>,
    @InjectRepository(Application)
    private readonly appsRepo: Repository<Application>,
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
    @InjectRepository(Environment)
    private readonly envsRepo: Repository<Environment>,
  ) {}

  findAllServers(filters?: {
    projectId?: number;
    provider?: string;
    status?: string;
  }) {
    const qb = this.serversRepo
      .createQueryBuilder('server')
      .leftJoinAndSelect('server.project', 'project')
      .leftJoinAndSelect('server.applications', 'applications')
      .orderBy('server.id', 'ASC');

    if (filters?.projectId) {
      qb.andWhere('project.id = :projectId', { projectId: filters.projectId });
    }
    if (filters?.provider) {
      qb.andWhere('LOWER(server.provider) = :provider', {
        provider: filters.provider.toLowerCase(),
      });
    }
    if (filters?.status) {
      qb.andWhere('server.status = :status', { status: filters.status });
    }

    return qb.getMany();
  }

  async createServer(data: {
    name: string;
    provider: string;
    region: string;
    cpu: number;
    ram: number;
    storage: number;
    ip: string;
    status?: string;
    projectId: number;
  }) {
    const project = await this.projectsRepo.findOne({
      where: { id: data.projectId },
    });
    if (!project) throw new NotFoundException('Project not found');

    const server = this.serversRepo.create({
      name: data.name,
      provider: data.provider,
      region: data.region,
      cpu: data.cpu,
      ram: data.ram,
      storage: data.storage,
      ip: data.ip,
      status: data.status ?? 'ONLINE',
      project,
    });
    return this.serversRepo.save(server);
  }

  async updateServer(
    id: number,
    data: Partial<{
      name: string;
      provider: string;
      region: string;
      cpu: number;
      ram: number;
      storage: number;
      ip: string;
      status: string;
      projectId: number;
    }>,
  ) {
    const server = await this.serversRepo.findOne({
      where: { id },
      relations: ['project'],
    });
    if (!server) throw new NotFoundException('Server not found');

    if (data.projectId !== undefined) {
      const project = await this.projectsRepo.findOne({
        where: { id: data.projectId },
      });
      if (!project) throw new NotFoundException('Project not found');
      server.project = project;
    }

    if (data.name !== undefined) server.name = data.name;
    if (data.provider !== undefined) server.provider = data.provider;
    if (data.region !== undefined) server.region = data.region;
    if (data.cpu !== undefined) server.cpu = data.cpu;
    if (data.ram !== undefined) server.ram = data.ram;
    if (data.storage !== undefined) server.storage = data.storage;
    if (data.ip !== undefined) server.ip = data.ip;
    if (data.status !== undefined) server.status = data.status;

    return this.serversRepo.save(server);
  }

  async deleteServer(id: number) {
    const result = await this.serversRepo.delete(id);
    if (!result.affected) throw new NotFoundException('Server not found');
    return { deleted: true };
  }

  findAllApplications(filters?: {
    serverId?: number;
    environmentId?: number;
    status?: string;
  }) {
    const qb = this.appsRepo
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.server', 'server')
      .leftJoinAndSelect('app.environment', 'environment')
      .orderBy('app.id', 'ASC');

    if (filters?.serverId) {
      qb.andWhere('server.id = :serverId', { serverId: filters.serverId });
    }
    if (filters?.environmentId) {
      qb.andWhere('environment.id = :environmentId', {
        environmentId: filters.environmentId,
      });
    }
    if (filters?.status) {
      qb.andWhere('app.status = :status', { status: filters.status });
    }

    return qb.getMany();
  }

  async createApplication(data: {
    name: string;
    version: string;
    status?: string;
    serverId: number;
    environmentId: number;
  }) {
    const server = await this.serversRepo.findOne({
      where: { id: data.serverId },
    });
    if (!server) throw new NotFoundException('Server not found');

    const environment = await this.envsRepo.findOne({
      where: { id: data.environmentId },
    });
    if (!environment) throw new NotFoundException('Environment not found');

    const app = this.appsRepo.create({
      name: data.name,
      version: data.version,
      status: data.status ?? 'RUNNING',
      server,
      environment,
    });
    return this.appsRepo.save(app);
  }

  async updateApplication(
    id: number,
    data: Partial<{
      name: string;
      version: string;
      status: string;
      serverId: number;
      environmentId: number;
    }>,
  ) {
    const app = await this.appsRepo.findOne({
      where: { id },
      relations: ['server', 'environment'],
    });
    if (!app) throw new NotFoundException('Application not found');

    if (data.serverId !== undefined) {
      const server = await this.serversRepo.findOne({
        where: { id: data.serverId },
      });
      if (!server) throw new NotFoundException('Server not found');
      app.server = server;
    }
    if (data.environmentId !== undefined) {
      const environment = await this.envsRepo.findOne({
        where: { id: data.environmentId },
      });
      if (!environment) throw new NotFoundException('Environment not found');
      app.environment = environment;
    }

    if (data.name !== undefined) app.name = data.name;
    if (data.version !== undefined) app.version = data.version;
    if (data.status !== undefined) app.status = data.status;

    return this.appsRepo.save(app);
  }

  async deleteApplication(id: number) {
    const result = await this.appsRepo.delete(id);
    if (!result.affected) throw new NotFoundException('Application not found');
    return { deleted: true };
  }
}
