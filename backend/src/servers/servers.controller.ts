import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../users/user.entity';
import { ServersService } from './servers.service';

class CreateServerDto {
  @IsString()
  name: string;

  @IsString()
  provider: string;

  @IsString()
  region: string;

  @IsInt()
  @Min(1)
  cpu: number;

  @IsInt()
  @Min(1)
  ram: number;

  @IsInt()
  @Min(1)
  storage: number;

  @IsString()
  ip: string;

  @IsOptional()
  @IsIn(['ONLINE', 'OFFLINE', 'MAINTENANCE'])
  status?: string;

  @IsInt()
  projectId: number;
}

class UpdateServerDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  provider?: string;

  @IsOptional()
  @IsString()
  region?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  cpu?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  ram?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  storage?: number;

  @IsOptional()
  @IsString()
  ip?: string;

  @IsOptional()
  @IsIn(['ONLINE', 'OFFLINE', 'MAINTENANCE'])
  status?: string;

  @IsOptional()
  @IsInt()
  projectId?: number;
}

class CreateApplicationDto {
  @IsString()
  name: string;

  @IsString()
  version: string;

  @IsOptional()
  @IsIn(['RUNNING', 'STOPPED', 'ERROR'])
  status?: string;

  @IsInt()
  serverId: number;

  @IsInt()
  environmentId: number;
}

class UpdateApplicationDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  version?: string;

  @IsOptional()
  @IsIn(['RUNNING', 'STOPPED', 'ERROR'])
  status?: string;

  @IsOptional()
  @IsInt()
  serverId?: number;

  @IsOptional()
  @IsInt()
  environmentId?: number;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ServersController {
  constructor(private readonly serversService: ServersService) {}

  @Get('servers')
  findAllServers(
    @Query('projectId') projectId?: string,
    @Query('provider') provider?: string,
    @Query('status') status?: string,
  ) {
    return this.serversService.findAllServers({
      projectId: projectId ? Number(projectId) : undefined,
      provider,
      status,
    });
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post('servers')
  createServer(@Body() dto: CreateServerDto) {
    return this.serversService.createServer(dto);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch('servers/:id')
  updateServer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateServerDto,
  ) {
    return this.serversService.updateServer(id, dto);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Delete('servers/:id')
  deleteServer(@Param('id', ParseIntPipe) id: number) {
    return this.serversService.deleteServer(id);
  }

  @Get('applications')
  findAllApplications(
    @Query('serverId') serverId?: string,
    @Query('environmentId') environmentId?: string,
    @Query('status') status?: string,
  ) {
    return this.serversService.findAllApplications({
      serverId: serverId ? Number(serverId) : undefined,
      environmentId: environmentId ? Number(environmentId) : undefined,
      status,
    });
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Post('applications')
  createApplication(@Body() dto: CreateApplicationDto) {
    return this.serversService.createApplication(dto);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Patch('applications/:id')
  updateApplication(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationDto,
  ) {
    return this.serversService.updateApplication(id, dto);
  }

  @Roles(Role.ADMIN, Role.DEVOPS)
  @Delete('applications/:id')
  deleteApplication(@Param('id', ParseIntPipe) id: number) {
    return this.serversService.deleteApplication(id);
  }
}
