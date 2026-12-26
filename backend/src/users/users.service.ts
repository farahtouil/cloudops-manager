import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Team } from './team.entity';
import { Role, User } from './user.entity';

export interface CreateUserInput {
  email: string;
  password: string;
  fullName: string;
  role?: Role;
  teamId?: number | null;
}

export interface UpdateUserInput {
  fullName?: string;
  role?: Role;
  teamId?: number | null;
  password?: string;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
    @InjectRepository(Team)
    private readonly teamsRepo: Repository<Team>,
  ) {}

  findAllUsers() {
    return this.usersRepo.find({
      relations: ['team'],
      order: { id: 'ASC' },
    });
  }

  async createUser(input: CreateUserInput) {
    const existing = await this.usersRepo.findOne({
      where: { email: input.email },
    });
    if (existing) throw new ConflictException('Email already exists');

    let team: Team | null = null;
    if (input.teamId) {
      team = await this.teamsRepo.findOne({ where: { id: input.teamId } });
      if (!team) throw new NotFoundException('Team not found');
    }

    const password = await bcrypt.hash(input.password, 10);
    const user = this.usersRepo.create({
      email: input.email,
      password,
      fullName: input.fullName,
      role: input.role ?? Role.VIEWER,
      team,
    });
    const saved = await this.usersRepo.save(user);
    return this.usersRepo.findOne({
      where: { id: saved.id },
      relations: ['team'],
    });
  }

  async updateUser(id: number, input: UpdateUserInput) {
    const user = await this.usersRepo.findOne({
      where: { id },
      relations: ['team'],
    });
    if (!user) throw new NotFoundException('User not found');

    if (input.fullName !== undefined) user.fullName = input.fullName;
    if (input.role !== undefined) user.role = input.role;
    if (input.password) user.password = await bcrypt.hash(input.password, 10);

    if (input.teamId !== undefined) {
      if (input.teamId === null) {
        user.team = null;
      } else {
        const team = await this.teamsRepo.findOne({
          where: { id: input.teamId },
        });
        if (!team) throw new NotFoundException('Team not found');
        user.team = team;
      }
    }

    return this.usersRepo.save(user);
  }

  async deleteUser(id: number) {
    const result = await this.usersRepo.delete(id);
    if (!result.affected) throw new NotFoundException('User not found');
    return { deleted: true };
  }

  findAllTeams() {
    return this.teamsRepo.find({
      relations: ['members', 'projects'],
      order: { id: 'ASC' },
    });
  }

  async createTeam(name: string) {
    const existing = await this.teamsRepo.findOne({ where: { name } });
    if (existing) throw new ConflictException('Team name already exists');
    return this.teamsRepo.save(this.teamsRepo.create({ name }));
  }

  async updateTeam(id: number, name: string) {
    const team = await this.teamsRepo.findOne({ where: { id } });
    if (!team) throw new NotFoundException('Team not found');
    team.name = name;
    return this.teamsRepo.save(team);
  }

  async deleteTeam(id: number) {
    const result = await this.teamsRepo.delete(id);
    if (!result.affected) throw new NotFoundException('Team not found');
    return { deleted: true };
  }
}
