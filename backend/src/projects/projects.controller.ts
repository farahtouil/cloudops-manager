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
import { IsIn, IsInt, IsOptional, IsString, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from '../users/user.entity';
import { ProjectsService } from './projects.service';

class CreateProjectDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  teamId?: number | null;
}

class UpdateProjectDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  teamId?: number | null;
}

class CreateEnvironmentDto {
  @IsString()
  @MinLength(2)
  name: string;

  @IsIn(['dev', 'staging', 'prod'])
  type: string;

  @IsInt()
  projectId: number;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get('projects')
  findAllProjects(
    @Query('teamId') teamId?: string,
    @Query('search') search?: string,
  ) {
    return this.projectsService.findAllProjects({
      teamId: teamId ? Number(teamId) : undefined,
      search,
    });
  }

  @Roles(Role.ADMIN)
  @Post('projects')
  createProject(@Body() dto: CreateProjectDto) {
    return this.projectsService.createProject(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('projects/:id')
  updateProject(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProjectDto,
  ) {
    return this.projectsService.updateProject(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('projects/:id')
  deleteProject(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.deleteProject(id);
  }

  @Get('environments')
  findAllEnvironments(@Query('projectId') projectId?: string) {
    return this.projectsService.findAllEnvironments(
      projectId ? Number(projectId) : undefined,
    );
  }

  @Roles(Role.ADMIN)
  @Post('environments')
  createEnvironment(@Body() dto: CreateEnvironmentDto) {
    return this.projectsService.createEnvironment(dto);
  }

  @Roles(Role.ADMIN)
  @Delete('environments/:id')
  deleteEnvironment(@Param('id', ParseIntPipe) id: number) {
    return this.projectsService.deleteEnvironment(id);
  }
}
