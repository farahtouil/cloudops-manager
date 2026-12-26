import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Role } from './user.entity';
import { UsersService } from './users.service';

class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @MinLength(2)
  fullName: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsInt()
  teamId?: number | null;
}

class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @IsOptional()
  @IsInt()
  teamId?: number | null;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;
}

class TeamDto {
  @IsString()
  @MinLength(2)
  name: string;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(Role.ADMIN)
  @Get('users')
  findAllUsers() {
    return this.usersService.findAllUsers();
  }

  @Roles(Role.ADMIN)
  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.usersService.createUser(dto);
  }

  @Roles(Role.ADMIN)
  @Patch('users/:id')
  updateUser(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.updateUser(id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('users/:id')
  deleteUser(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.deleteUser(id);
  }

  @Get('teams')
  findAllTeams() {
    return this.usersService.findAllTeams();
  }

  @Roles(Role.ADMIN)
  @Post('teams')
  createTeam(@Body() dto: TeamDto) {
    return this.usersService.createTeam(dto.name);
  }

  @Roles(Role.ADMIN)
  @Patch('teams/:id')
  updateTeam(@Param('id', ParseIntPipe) id: number, @Body() dto: TeamDto) {
    return this.usersService.updateTeam(id, dto.name);
  }

  @Roles(Role.ADMIN)
  @Delete('teams/:id')
  deleteTeam(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.deleteTeam(id);
  }
}
