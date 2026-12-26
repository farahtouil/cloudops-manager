import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from '../users/team.entity';
import { Environment } from './environment.entity';
import { Project } from './project.entity';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepo: Repository<Project>,
    @InjectRepository(Environment)
    private readonly envsRepo: Repository<Environment>,
    @InjectRepository(Team)
    private readonly teamsRepo: Repository<Team>,
  ) {}

  async findAllProjects(filters?: { teamId?: number; search?: string }) {
    const qb = this.projectsRepo
      .createQueryBuilder('project')
      .leftJoinAndSelect('project.team', 'team')
      .leftJoinAndSelect('project.environments', 'environments')
      .leftJoinAndSelect('project.servers', 'servers')
      .orderBy('project.id', 'ASC');

    if (filters?.teamId) {
      qb.andWhere('team.id = :teamId', { teamId: filters.teamId });
    }
    if (filters?.search) {
      qb.andWhere(
        '(LOWER(project.name) LIKE :q OR LOWER(project.description) LIKE :q)',
        { q: `%${filters.search.toLowerCase()}%` },
      );
    }

    return qb.getMany();
  }

  async createProject(data: {
    name: string;
    description?: string;
    teamId?: number | null;
  }) {
    let team: Team | null = null;
    if (data.teamId) {
      team = await this.teamsRepo.findOne({ where: { id: data.teamId } });
      if (!team) throw new NotFoundException('Team not found');
    }

    const project = this.projectsRepo.create({
      name: data.name,
      description: data.description ?? '',
      team,
    });
    const saved = await this.projectsRepo.save(project);
    return this.projectsRepo.findOne({
      where: { id: saved.id },
      relations: ['team', 'environments', 'servers'],
    });
  }

  async updateProject(
    id: number,
    data: { name?: string; description?: string; teamId?: number | null },
  ) {
    const project = await this.projectsRepo.findOne({
      where: { id },
      relations: ['team'],
    });
    if (!project) throw new NotFoundException('Project not found');

    if (data.name !== undefined) project.name = data.name;
    if (data.description !== undefined) project.description = data.description;
    if (data.teamId !== undefined) {
      if (data.teamId === null) {
        project.team = null;
      } else {
        const team = await this.teamsRepo.findOne({
          where: { id: data.teamId },
        });
        if (!team) throw new NotFoundException('Team not found');
        project.team = team;
      }
    }

    return this.projectsRepo.save(project);
  }

  async deleteProject(id: number) {
    const result = await this.projectsRepo.delete(id);
    if (!result.affected) throw new NotFoundException('Project not found');
    return { deleted: true };
  }

  findAllEnvironments(projectId?: number) {
    if (projectId) {
      return this.envsRepo.find({
        where: { project: { id: projectId } },
        relations: ['project'],
        order: { id: 'ASC' },
      });
    }
    return this.envsRepo.find({
      relations: ['project'],
      order: { id: 'ASC' },
    });
  }

  async createEnvironment(data: {
    name: string;
    type: string;
    projectId: number;
  }) {
    const project = await this.projectsRepo.findOne({
      where: { id: data.projectId },
    });
    if (!project) throw new NotFoundException('Project not found');

    const env = this.envsRepo.create({
      name: data.name,
      type: data.type,
      project,
    });
    return this.envsRepo.save(env);
  }

  async deleteEnvironment(id: number) {
    const result = await this.envsRepo.delete(id);
    if (!result.affected) throw new NotFoundException('Environment not found');
    return { deleted: true };
  }
}
